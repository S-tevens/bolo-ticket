// Optional settings. Every value has a default, so the app runs with no .env file at all.
import type { Lang } from "./types";

const env = import.meta.env;
const num = (v: string | undefined, fallback: number) => (v && !Number.isNaN(Number(v)) ? Number(v) : fallback);

export const config = {
  /** Silence before the kiosk prompts once ("I'm listening"). */
  silenceMs: num(env.VITE_SILENCE_MS, 8000),
  /** Further silence after that prompt before the session is cleared. */
  resetMs: num(env.VITE_RESET_MS, 30000),
  /** Language the kiosk greets in. */
  defaultLang: ((env.VITE_DEFAULT_LANG as Lang | undefined) ?? "hi") as Lang,
};
