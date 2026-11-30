// In-memory session metrics for /admin and /compare.
// Deliberately stores no audio and no transcripts — only counts, timings and the final ticket details.
import { useSyncExternalStore } from "react";
import { api } from "../api";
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
  /** Globally unique, so sessions from several kiosks or tabs don't collide on the server. */
  uid: string;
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

const newUid = () => (crypto.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`);

// Sessions changed since the last save; flushed to the API shortly after, in one batch.
const dirty = new Set<SessionMetrics>();
let saveTimer: number | undefined;
function scheduleSave() {
  if (typeof window !== "undefined" && new URLSearchParams(window.location.search).get("pilot") === "1") {
    dirty.clear();
    return;
  }
  if (saveTimer !== undefined || typeof window === "undefined") return;
  saveTimer = window.setTimeout(() => {
    saveTimer = undefined;
    const batch = [...dirty];
    dirty.clear();
    for (const s of batch) void api.saveSession(s.uid, s);
  }, 1500);
}

const emit = (changed?: SessionMetrics | null) => {
  sessions = [...sessions];
  if (changed) {
    dirty.add(changed);
    scheduleSave();
  }
  listeners.forEach((l) => l());
};

export const metrics = {
  begin(lang: Lang, mode: SessionMetrics["mode"] = "voice"): SessionMetrics {
    if (current && mode === "voice") return current;
    current = {
      id: nextId++, uid: newUid(), mode, startedAt: Date.now(), lang, langsUsed: [lang],
      turns: 0, taps: 0, corrections: 0, failures: 0, helperUsed: false, outcome: "in-progress",
    };
    sessions.push(current);
    emit(current);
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
    emit(c);
  },

  setLang(lang: Lang) {
    if (!current) return;
    current.lang = lang;
    if (!current.langsUsed.includes(lang)) current.langsUsed.push(lang);
    emit(current);
  },

  /** Manual form sessions for the voice-vs-typing comparison. */
  recordManual(startedAt: number, taps: number, order: OrderSummary): SessionMetrics {
    const s: SessionMetrics = {
      id: nextId++, uid: newUid(), mode: "manual", startedAt, lang: "en", langsUsed: ["en"], turns: 0, taps,
      corrections: 0, failures: 0, helperUsed: false, confirmedAt: Date.now(), outcome: "confirmed", order,
    };
    sessions.push(s);
    emit(s);
    return s;
  },

  clear() {
    sessions = [];
    current = null;
    dirty.clear();
    emit();
    // Clear this view only. Public visitors cannot erase saved evidence.
  },

  /**
   * Merge sessions saved by the API (other tabs, other kiosks, earlier visits) into the list.
   * Returns false when the API isn't reachable, so the admin page can say it's showing this tab only.
   */
  async loadSaved(): Promise<boolean> {
    const saved = await api.sessions<SessionMetrics>();
    if (!saved) return false;
    const local = new Map(sessions.map((s) => [s.uid, s]));
    const merged = [...sessions];
    for (const s of saved) if (s?.uid && !local.has(s.uid)) merged.push(s);
    merged.sort((a, b) => a.startedAt - b.startedAt);
    sessions = merged;
    listeners.forEach((l) => l());
    return true;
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
