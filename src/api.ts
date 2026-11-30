// Small client for the Bolo Ticket API. Every call has a timeout and returns null on failure,
// so the kiosk keeps working (offline mode) when the API isn't running, e.g. a plain `npm run dev`.
import type { Lang, TravelDay } from "./types";

async function call<T>(path: string, init: RequestInit = {}, timeoutMs = 4000): Promise<T | null> {
  const controller = new AbortController();
  const cancel = () => controller.abort();
  init.signal?.addEventListener("abort", cancel, { once: true });
  if (init.signal?.aborted) controller.abort();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(path, {
      ...init,
      signal: controller.signal,
      headers: init.body ? { "Content-Type": "application/json", ...init.headers } : init.headers,
    });
    if (!res.ok) return null;
    if (res.status === 204) return {} as T;
    return (await res.json()) as T;
  } catch {
    return null;
  } finally {
    init.signal?.removeEventListener("abort", cancel);
    window.clearTimeout(timer);
  }
}

export interface ServerTicket {
  id: string;
  sig: string;
  travelDate: string;
  fare: { perAdult: number; perChild: number; total: number };
  issuedAt: string;
}

export interface TicketDetails {
  id: string;
  origin: { code: string; name: string };
  dest: { code: string; name: string };
  adults: number;
  children: number;
  cls: string;
  travelDate: string;
  fare: { total: number };
  payMethod: string;
  issuedAt: string;
}

export type Verification = { status: "valid"; ticket: TicketDetails } | { status: "invalid"; reason: "not-found" | "bad-signature" };

export const api = {
  config: () => call<{ wispr: boolean }>("/api/config", {}, 2500),

  issueTicket: (body: { dest: string; adults: number; children: number; day: TravelDay; payMethod: "upi" | "cash"; lang: Lang }) =>
    call<ServerTicket>("/api/tickets", { method: "POST", body: JSON.stringify(body) }),

  /** null = the API couldn't be reached; otherwise the server's verdict. */
  verifyTicket: async (id: string, sig: string): Promise<Verification | null> => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 5000);
    try {
      const res = await fetch(`/api/tickets/${encodeURIComponent(id)}?s=${encodeURIComponent(sig)}`, { signal: controller.signal });
      if (res.status !== 200 && res.status !== 404) return null;
      const body = (await res.json()) as Verification;
      return body?.status ? body : null;
    } catch {
      return null;
    } finally {
      window.clearTimeout(timer);
    }
  },

  transcribe: (audio: string, lang: Lang, signal?: AbortSignal) =>
    call<{ text: string; detectedLanguage?: string }>("/api/transcribe", { method: "POST", body: JSON.stringify({ audio, lang }), signal }, 15000),

  saveSession: (id: string, data: unknown) => call<object>(`/api/metrics/sessions/${encodeURIComponent(id)}`, { method: "PUT", body: JSON.stringify(data) }, 3000),
  sessions: <T,>() => call<T[]>("/api/metrics/sessions", {}, 3000),
};
