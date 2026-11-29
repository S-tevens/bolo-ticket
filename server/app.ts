// The Bolo Ticket API: health, config, optional Wispr transcription, ticket issuing and checking,
// and session metrics. Plain node:http, no framework, so the server has no runtime dependencies.
import type { IncomingMessage, ServerResponse } from "node:http";
import { readFileSync } from "node:fs";
import type { Db } from "./db.ts";
import { issueTicket, TicketError, validateRequest, verifyTicket } from "./tickets.ts";
import { transcribe, WisprError } from "./wispr.ts";

export interface AppOptions {
  db: Db;
  secret: string;
  wisprKey?: string;
  fetchImpl?: typeof fetch;
}

const MAX_BODY = 10 * 1024 * 1024; // ~6 minutes of 16 kHz WAV as base64 fits comfortably
const MAX_SESSIONS = 500;

// Station names, sent to Wispr as vocabulary so it spells them the way the kiosk matches them.
const VOCAB: string[] = (() => {
  const data = JSON.parse(readFileSync(new URL("../src/data/stations.json", import.meta.url), "utf8")) as {
    stations: { name: string; aliases: string[] }[];
  };
  return [...new Set(data.stations.flatMap((s) => [s.name, ...s.aliases]))];
})();

class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

function send(res: ServerResponse, status: number, body: unknown) {
  const json = JSON.stringify(body);
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
  res.end(json);
}

async function readJson(req: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    size += (chunk as Buffer).length;
    if (size > MAX_BODY) throw new HttpError(413, "request too large");
    chunks.push(chunk as Buffer);
  }
  if (!size) return {};
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    throw new HttpError(400, "invalid JSON");
  }
}

export function createApp(opts: AppOptions) {
  const { db, secret, wisprKey } = opts;
  const startedAt = Date.now();

  return async function handle(req: IncomingMessage, res: ServerResponse) {
    const url = new URL(req.url ?? "/", "http://localhost");
    const path = url.pathname.replace(/\/+$/, "") || "/";
    const method = req.method ?? "GET";
    try {
      if (method === "GET" && path === "/api/health") {
        db.prepare("SELECT 1").get();
        return send(res, 200, { ok: true, uptimeSec: Math.round((Date.now() - startedAt) / 1000), wispr: !!wisprKey, db: "ok" });
      }

      if (method === "GET" && path === "/api/config") {
        return send(res, 200, { wispr: !!wisprKey });
      }

      if (method === "POST" && path === "/api/transcribe") {
        if (!wisprKey) throw new HttpError(503, "Wispr speech is not configured on this server");
        const body = (await readJson(req)) as { audio?: unknown; lang?: unknown };
        if (typeof body.audio !== "string" || body.audio.length < 100) throw new HttpError(400, "audio must be base64 WAV");
        const lang = typeof body.lang === "string" ? body.lang : "hi";
        try {
          return send(res, 200, await transcribe(wisprKey, body.audio, lang, VOCAB, opts.fetchImpl));
        } catch (err) {
          if (err instanceof WisprError) {
            // Never echo the key; report a short reason so the kiosk can fall back to browser speech.
            console.warn(`[transcribe] ${err.message}`);
            throw new HttpError(err.status === 401 ? 502 : err.status >= 500 ? err.status : 502, "speech service unavailable");
          }
          throw err;
        }
      }

      if (method === "POST" && path === "/api/tickets") {
        const request = validateRequest(await readJson(req));
        return send(res, 201, issueTicket(db, secret, request));
      }

      const ticketMatch = path.match(/^\/api\/tickets\/([A-Z0-9-]{4,20})$/);
      if (method === "GET" && ticketMatch) {
        const result = verifyTicket(db, secret, ticketMatch[1], url.searchParams.get("s") ?? "");
        return send(res, result.status === "valid" ? 200 : 404, result);
      }

      if (method === "PUT" && path.startsWith("/api/metrics/sessions/")) {
        const id = decodeURIComponent(path.slice("/api/metrics/sessions/".length));
        if (!/^[\w-]{1,64}$/.test(id)) throw new HttpError(400, "bad session id");
        const data = await readJson(req);
        if (!data || typeof data !== "object") throw new HttpError(400, "session must be an object");
        // Counts and timings only: drop anything that looks like free text before storing.
        const clean = JSON.stringify(data, (key, value) => (key === "heard" || key === "transcript" || key === "text" ? undefined : value));
        if (clean.length > 8_000) throw new HttpError(413, "session too large");
        db.prepare(
          "INSERT INTO sessions (id, data, updated_at) VALUES (?, ?, ?) ON CONFLICT(id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at",
        ).run(id, clean, new Date().toISOString());
        return send(res, 204, null);
      }

      if (method === "GET" && path === "/api/metrics/sessions") {
        const rows = db.prepare("SELECT data FROM sessions ORDER BY updated_at DESC LIMIT ?").all(MAX_SESSIONS) as { data: string }[];
        return send(res, 200, rows.map((r) => JSON.parse(r.data)).reverse());
      }

      if (method === "DELETE" && path === "/api/metrics/sessions") {
        db.prepare("DELETE FROM sessions").run();
        return send(res, 204, null);
      }

      throw new HttpError(404, "not found");
    } catch (err) {
      if (err instanceof HttpError) return send(res, err.status, { error: err.message });
      if (err instanceof TicketError) return send(res, 400, { error: err.message });
      console.error("[api]", err);
      return send(res, 500, { error: "internal error" });
    }
  };
}
