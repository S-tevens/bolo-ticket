import phrases from "../data/phrases.json";
import type { Lang, Station } from "../types";

export type PhraseKey = keyof typeof phrases;
export type Vars = Record<string, string | number>;

/** Translated kiosk line with {placeholders} filled in. Falls back to Hindi, then English. */
export function t(key: PhraseKey, lang: Lang, vars: Vars = {}): string {
  const entry = phrases[key] as Record<string, string>;
  const template = entry[lang] ?? entry.hi ?? entry.en ?? String(key);
  return template.replace(/\{(\w+)\}/g, (_, name: string) => String(vars[name] ?? ""));
}

const SCRIPT: Partial<Record<Lang, RegExp>> = {
  hi: /[ऀ-ॿ]/,
  bho: /[ऀ-ॿ]/,
  bn: /[ঀ-৿]/,
  or: /[଀-୿]/,
  ta: /[஀-௿]/,
};

/** The station's name written in the passenger's script when we have it (e.g. "पटना जंक्शन"), else the English name. */
export function localName(station: Station, lang: Lang): string {
  const script = SCRIPT[lang];
  if (!script) return station.name;
  const inScript = station.aliases.filter((a) => script.test(a));
  // Prefer the longest alias (usually the full name, e.g. "पटना जंक्शन" over "पटना").
  return inScript.sort((a, b) => b.length - a.length)[0] ?? station.name;
}
