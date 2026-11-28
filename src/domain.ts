import fares from "./data/fares.json";
import trainData from "./data/trains.json";
import { LANGS, type Lang, type Order, type TimePref, type Train, type TravelDay } from "./types";

export const TRAINS: Train[] = trainData.trains;

const roundTo5 = (n: number) => Math.max(5, Math.round(n / 5) * 5);

/** Demo fare from the fictional per-km formula in fares.json. Children pay half. */
export function fareFor(order: Order): { perAdult: number; perChild: number; total: number } {
  const km = order.dest?.km ?? 0;
  const c = fares.classes[order.cls];
  const perAdult = roundTo5(c.base + c.perKm * km);
  const perChild = roundTo5(perAdult * fares.childFactor);
  const total = perAdult * (order.adults ?? 0) + perChild * (order.children ?? 0);
  return { perAdult, perChild, total };
}

const hour = (hhmm: string) => Number(hhmm.split(":")[0]);

/** Sample trains that stop at the destination, filtered by the passenger's time preference. */
export function trainsFor(destCode: string | undefined, timePref?: TimePref, day: TravelDay = "today", now = new Date()): Train[] {
  if (!destCode) return [];
  const all = TRAINS.filter((t) => t.stops.includes(destCode)).sort((a, b) => a.departs.localeCompare(b.departs));
  const nowStr = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  let list = all;
  if (timePref === "tonight") list = all.filter((t) => hour(t.departs) >= 18);
  else if (timePref === "morning") list = all.filter((t) => hour(t.departs) < 12);
  else if (day === "today") list = all.filter((t) => t.departs >= nowStr);
  return list.length ? list : all;
}

export function formatDate(day: TravelDay, lang: Lang, now = new Date()): string {
  const d = new Date(now);
  if (day === "tomorrow") d.setDate(d.getDate() + 1);
  const locale = LANGS.find((l) => l.code === lang)?.bcp47 ?? "en-IN";
  try {
    return d.toLocaleDateString(locale, { day: "numeric", month: "long" });
  } catch {
    return d.toLocaleDateString("en-IN", { day: "numeric", month: "long" });
  }
}

export function newTicketNumber(): string {
  return "DEMO-" + Math.random().toString(36).slice(2, 8).toUpperCase();
}
