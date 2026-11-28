// In-memory session metrics for /admin and /compare.
// Deliberately stores no audio and no transcripts — only counts, timings and the final ticket details.
import { useSyncExternalStore } from "react";
import type { MetricEvent } from "../kiosk/kioskMachine";
import type { Lang } from "../types";

export interface OrderSummary {
  dest: string;
  adults: number;
  children: number;
  cls: string;
  day: string;
}

export interface SessionMetrics {
  id: number;
  mode: "voice" | "manual";
  startedAt: number;
  lang: Lang;
  langsUsed: Lang[];
  turns: number;
  taps: number;
  corrections: number;
  failures: number;
  helperUsed: boolean;
  confirmedAt?: number;
  ticketAt?: number;
  outcome: "in-progress" | "ticket" | "confirmed" | "cancelled" | "timeout";
  order?: OrderSummary;
}

let sessions: SessionMetrics[] = [];
let current: SessionMetrics | null = null;
let nextId = 1;
const listeners = new Set<() => void>();

const emit = () => {
  sessions = [...sessions];
  listeners.forEach((l) => l());
};

export const metrics = {
  begin(lang: Lang, mode: SessionMetrics["mode"] = "voice"): SessionMetrics {
    if (current && mode === "voice") return current;
    current = {
      id: nextId++, mode, startedAt: Date.now(), lang, langsUsed: [lang],
      turns: 0, taps: 0, corrections: 0, failures: 0, helperUsed: false, outcome: "in-progress",
    };
    sessions.push(current);
    emit();
    return current;
  },

  record(events: MetricEvent[], lang: Lang, order?: OrderSummary) {
    if (!current || !events.length) {
      if (current && current.lang !== lang) this.setLang(lang);
      return;
    }
    const c = current;
    for (const e of events) {
      if (e === "turn") c.turns++;
      else if (e === "tap") c.taps++;
      else if (e === "correction") c.corrections++;
      else if (e === "failure") c.failures++;
      else if (e === "helper") c.helperUsed = true;
      else if (e === "confirmed") {
        c.confirmedAt = Date.now();
        c.outcome = "confirmed";
        if (order) c.order = order;
      } else if (e === "ticket") {
        c.ticketAt = Date.now();
        c.outcome = "ticket";
      } else if (e === "cancelled" || e === "timeout") {
        c.outcome = e;
        current = null;
      }
    }
    if (c.outcome === "ticket") current = null;
    if (!c.langsUsed.includes(lang)) c.langsUsed.push(lang);
    c.lang = lang;
    emit();
  },

  setLang(lang: Lang) {
    if (!current) return;
    current.lang = lang;
    if (!current.langsUsed.includes(lang)) current.langsUsed.push(lang);
    emit();
  },

  /** Manual form sessions for the voice-vs-typing comparison. */
  recordManual(startedAt: number, taps: number, order: OrderSummary): SessionMetrics {
    const s: SessionMetrics = {
      id: nextId++, mode: "manual", startedAt, lang: "en", langsUsed: ["en"], turns: 0, taps,
      corrections: 0, failures: 0, helperUsed: false, confirmedAt: Date.now(), outcome: "confirmed", order,
    };
    sessions.push(s);
    emit();
    return s;
  },

  clear() {
    sessions = [];
    current = null;
    emit();
  },

  all: () => sessions,
  subscribe(l: () => void) {
    listeners.add(l);
    return () => listeners.delete(l);
  },
};

export const useSessions = () => useSyncExternalStore(metrics.subscribe, metrics.all);

export const timeToConfirm = (s: SessionMetrics) => (s.confirmedAt ? s.confirmedAt - s.startedAt : undefined);
export const timeToTicket = (s: SessionMetrics) => (s.ticketAt ? s.ticketAt - s.startedAt : undefined);
export const fmtSeconds = (ms?: number) => (ms === undefined ? "—" : `${(ms / 1000).toFixed(1)} s`);
