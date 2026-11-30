// Public prototype telemetry is unverified. Accept only bounded counts and known journey fields.
// Never persist arbitrary caller-provided text, even under an unexpected or nested key.
const LANGS = ["hi", "bho", "bn", "or", "ta", "en"];
const OUTCOMES = ["in-progress", "ticket", "confirmed", "cancelled", "timeout"];
const integer = (v: unknown, max: number) => typeof v === "number" && Number.isSafeInteger(v) && v >= 0 && v <= max;
export function cleanSession(value: unknown, uid: string): Record<string, unknown> | null {
  if (!value || typeof value !== "object") return null;
  const s = value as Record<string, unknown>;
  if (typeof s.lang !== "string" || !LANGS.includes(s.lang) || typeof s.mode !== "string" || !["voice", "manual"].includes(s.mode) || typeof s.outcome !== "string" || !OUTCOMES.includes(s.outcome)) return null;
  if (!integer(s.id, 1e9) || !integer(s.startedAt, Date.now() + 60000) || typeof s.helperUsed !== "boolean") return null;
  const result: Record<string, unknown> = { uid, id: s.id, mode: s.mode, lang: s.lang, startedAt: s.startedAt, helperUsed: s.helperUsed, outcome: s.outcome };
  for (const key of ["turns", "taps", "corrections", "failures"]) {
    if (!integer(s[key], 10000)) return null;
    result[key] = s[key];
  }
  result.langsUsed = Array.isArray(s.langsUsed) ? [...new Set(s.langsUsed.filter(l => typeof l === "string" && LANGS.includes(l)))].slice(0, 6) : [s.lang];
  for (const key of ["confirmedAt", "ticketAt"]) {
    if (s[key] === undefined) continue;
    if (!integer(s[key], Date.now() + 60000) || Number(s[key]) < Number(s.startedAt)) return null;
    result[key] = s[key];
  }
  if (s.order && typeof s.order === "object") {
    const o = s.order as Record<string, unknown>;
    if (typeof o.dest !== "string" || !/^[A-Z0-9]{2,5}$/.test(o.dest) || !integer(o.adults, 9) || !integer(o.children, 9) || Number(o.adults) + Number(o.children) > 9 || o.cls !== "GEN" || typeof o.day !== "string" || !["today", "tomorrow"].includes(o.day)) return null;
    result.order = { dest: o.dest, adults: o.adults, children: o.children, cls: o.cls, day: o.day };
  }
  return result;
}
