import { indiaTimeOfDay, journeyCalendarDate } from "./shared/journeyTime";
import { computeFare, type Fare } from "./shared/fare";
import fares from "./data/fares.json";
import trainData from "./data/trains.json";
import { LANGS, type Lang, type Order, type TimePref, type Train, type TravelDay } from "./types";

export const TRAINS: Train[] = trainData.trains;

/** Demo fare from the fictional per-km formula in fares.json. Children pay half. Same rules as the server. */
export function fareFor(order: Order): Fare {
  return computeFare(fares, order.cls, order.dest?.km ?? 0, order.adults ?? 0, order.children ?? 0);
}

const hour = (hhmm: string) => Number(hhmm.split(":")[0]);

/** Sample trains that stop at the destination, filtered by the passenger's time preference. */
export function trainsFor(destCode: string | undefined, timePref?: TimePref, day: TravelDay = "today", now = new Date()): Train[] {
  if (!destCode) return [];
  const all = TRAINS.filter((t) => t.stops.includes(destCode)).sort((a, b) => a.departs.localeCompare(b.departs));
  const nowStr = indiaTimeOfDay(now);
  let list = all;
  if (timePref === "tonight") list = all.filter((t) => hour(t.departs) >= 18);
  else if (timePref === "morning") list = all.filter((t) => hour(t.departs) < 12);
  else if (day === "today") list = all.filter((t) => t.departs >= nowStr);
  return list.length ? list : all;
}

export function formatDate(day: TravelDay, lang: Lang, now = new Date()): string {
  const d = journeyCalendarDate(day, now);
  const locale = LANGS.find((l) => l.code === lang)?.bcp47 ?? "en-IN";
  try {
    return d.toLocaleDateString(locale, { day: "numeric", month: "long", timeZone: "UTC" });
  } catch {
    return d.toLocaleDateString("en-IN", { day: "numeric", month: "long", timeZone: "UTC" });
  }
}

export function newTicketNumber(): string {
  return "SAMPLE-" + Math.random().toString(36).slice(2, 8).toUpperCase();
}
