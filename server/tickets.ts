// Ticket issuing and verification. The server is the authority on fare, booking ID and signature,
// so a ticket's QR code can be checked later and a tampered ticket is rejected.
import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
import { readFileSync } from "node:fs";
import { computeFare, type FareTable } from "../src/shared/fare.ts";
import type { Db } from "./db.ts";

interface StationRecord {
  code: string;
  name: string;
  km: number;
}

const dataDir = new URL("../src/data/", import.meta.url);
const stationData = JSON.parse(readFileSync(new URL("stations.json", dataDir), "utf8")) as { origin: string; stations: StationRecord[]; directory: StationRecord[] };
const fareTable = JSON.parse(readFileSync(new URL("fares.json", dataDir), "utf8")) as FareTable;
const STATIONS = new Map([...stationData.stations, ...stationData.directory].map((s) => [s.code, s]));
export const ORIGIN_CODE = stationData.origin;

export const PAY_METHODS = ["upi", "cash"] as const;
export const LANGS = ["hi", "bho", "bn", "or", "ta", "en"] as const;
const MAX_PASSENGERS = 9;

export interface TicketRequest {
  dest: string;
  adults: number;
  children: number;
  cls?: string;
  day: "today" | "tomorrow";
  payMethod: (typeof PAY_METHODS)[number];
  lang: (typeof LANGS)[number];
}

export interface Ticket {
  id: string;
  sig: string;
  origin: { code: string; name: string };
  dest: { code: string; name: string };
  adults: number;
  children: number;
  cls: string;
  travelDate: string;
  fare: { perAdult: number; perChild: number; total: number };
  payMethod: string;
  lang: string;
  issuedAt: string;
}

export class TicketError extends Error {}

const isInt = (n: unknown): n is number => typeof n === "number" && Number.isInteger(n);

/** Validate untrusted input from the kiosk. Throws TicketError with a short reason. */
export function validateRequest(body: unknown): TicketRequest {
  if (!body || typeof body !== "object") throw new TicketError("body must be a JSON object");
  const b = body as Record<string, unknown>;
  if (typeof b.dest !== "string" || !STATIONS.has(b.dest) || b.dest === ORIGIN_CODE) throw new TicketError("unknown destination");
  if (!isInt(b.adults) || !isInt(b.children) || b.adults < 0 || b.children < 0) throw new TicketError("adults and children must be whole numbers");
  const total = b.adults + b.children;
  if (total < 1 || total > MAX_PASSENGERS) throw new TicketError(`between 1 and ${MAX_PASSENGERS} passengers`);
  if (b.adults < 1) throw new TicketError("at least one adult must travel");
  if (b.cls !== undefined && b.cls !== "GEN") throw new TicketError("only General (GEN) tickets are sold here");
  if (b.day !== "today" && b.day !== "tomorrow") throw new TicketError("day must be today or tomorrow");
  if (!PAY_METHODS.includes(b.payMethod as never)) throw new TicketError("payMethod must be upi or cash");
  const lang = LANGS.includes(b.lang as never) ? (b.lang as TicketRequest["lang"]) : "hi";
  return { dest: b.dest, adults: b.adults, children: b.children, cls: "GEN", day: b.day, payMethod: b.payMethod as TicketRequest["payMethod"], lang };
}

/** Journey date in India Standard Time, as YYYY-MM-DD. */
export function travelDate(day: "today" | "tomorrow", now = new Date()): string {
  const ist = new Date(now.getTime() + 5.5 * 3600_000);
  if (day === "tomorrow") ist.setUTCDate(ist.getUTCDate() + 1);
  return ist.toISOString().slice(0, 10);
}

const ID_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O or 1/I, so it reads aloud clearly
const newId = () => "BT-" + Array.from({ length: 8 }, () => ID_ALPHABET[randomInt(ID_ALPHABET.length)]).join("");

function sign(secret: string, t: Pick<Ticket, "id" | "dest" | "adults" | "children" | "travelDate" | "fare">): string {
  const payload = [t.id, t.dest.code, t.adults, t.children, t.travelDate, t.fare.total].join("|");
  return createHmac("sha256", secret).update(payload).digest("base64url").slice(0, 16);
}

export function issueTicket(db: Db, secret: string, req: TicketRequest, now = new Date()): Ticket {
  const dest = STATIONS.get(req.dest)!;
  const origin = STATIONS.get(ORIGIN_CODE) ?? { code: ORIGIN_CODE, name: ORIGIN_CODE, km: 0 };
  const fare = computeFare(fareTable, "GEN", dest.km, req.adults, req.children);
  const base = {
    id: newId(),
    origin: { code: origin.code, name: origin.name },
    dest: { code: dest.code, name: dest.name },
    adults: req.adults,
    children: req.children,
    cls: "GEN",
    travelDate: travelDate(req.day, now),
    fare,
    payMethod: req.payMethod,
    lang: req.lang,
    issuedAt: now.toISOString(),
  };
  const ticket: Ticket = { ...base, sig: sign(secret, base) };
  db.prepare(
    `INSERT INTO tickets (id, sig, origin, dest, adults, children, cls, travel_date, fare_total, pay_method, lang, issued_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(ticket.id, ticket.sig, origin.code, dest.code, ticket.adults, ticket.children, ticket.cls, ticket.travelDate, fare.total, ticket.payMethod, ticket.lang, ticket.issuedAt);
  return ticket;
}

export type Verification =
  | { status: "valid"; ticket: Omit<Ticket, "sig"> }
  | { status: "invalid"; reason: "not-found" | "bad-signature" };

/** Check a ticket ID and signature from a scanned QR code. */
export function verifyTicket(db: Db, secret: string, id: string, sig: string): Verification {
  const row = db.prepare("SELECT * FROM tickets WHERE id = ?").get(id) as Record<string, string | number> | undefined;
  if (!row) return { status: "invalid", reason: "not-found" };
  const dest = STATIONS.get(String(row.dest));
  const origin = STATIONS.get(String(row.origin));
  const adults = Number(row.adults);
  const children = Number(row.children);
  const fare = computeFare(fareTable, String(row.cls), dest?.km ?? 0, adults, children);
  const ticket = {
    id: String(row.id),
    origin: { code: String(row.origin), name: origin?.name ?? String(row.origin) },
    dest: { code: String(row.dest), name: dest?.name ?? String(row.dest) },
    adults,
    children,
    cls: String(row.cls),
    travelDate: String(row.travel_date),
    fare: { ...fare, total: Number(row.fare_total) },
    payMethod: String(row.pay_method),
    lang: String(row.lang),
    issuedAt: String(row.issued_at),
  };
  const expected = sign(secret, ticket);
  const a = Buffer.from(expected);
  const b = Buffer.from(sig);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return { status: "invalid", reason: "bad-signature" };
  return { status: "valid", ticket };
}
