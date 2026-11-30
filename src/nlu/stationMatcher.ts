import stationData from "../data/stations.json";
import type { Station, StationCandidate } from "../types";
import { levenshtein, normalize, phonetic, similarity, tokenize } from "./normalize";

export const STATIONS: Station[] = [...stationData.stations, ...stationData.directory];
export const ORIGIN: Station = STATIONS.find((s) => s.code === stationData.origin)!;
export const COMMON_CODES: string[] = stationData.common;

const STATION_BY_CODE = new Map(STATIONS.map(station => [station.code, station]));
export const byCode = (code: string): Station | undefined => STATION_BY_CODE.get(code);

/** Minimum similarity for a station to count as heard at all. */
export const MIN_MATCH = 0.72;
/** Below this, the kiosk confirms the station with cards even if it is the only match. */
export const CONFIRM_BELOW = 0.8;
/** Candidates within this distance of the best score are treated as equally likely (ambiguous). */
export const TIE_MARGIN = 0.04;

// Words that look like station codes or short names but are everyday words in a request.
const NOT_A_STATION = new Set([
  "do", "ek", "ke", "ka", "ki", "se", "ko", "log", "aaj", "kal", "raat", "jana", "jaana", "general",
  "ticket", "tickets", "to", "for", "and", "the", "gaadi", "gadi", "wali", "wala", "train", "mein", "me",
  "bade", "bachche", "bacche", "hai", "chahiye", "dena", "dijiye", "please", "abhi", "subah", "sleeper",
]);

interface PreparedAlias {
  station: Station;
  text: string;
  words: number;
}

const PREPARED: PreparedAlias[] = stationData.stations.flatMap((station) =>
  [...new Set([station.name, ...station.aliases].map((a) => phonetic(normalize(a))))]
    .filter((text) => [...text].length >= 3)
    .map((text) => ({ station, text, words: text.split(" ").length })),
);

// Index exact names and single-character deletions so typo matching does not
// scan the full catalog on each spoken or typed request.
const DIRECTORY_NAMES = new Map<string, string[]>();
const TYPO_NAMES = new Map<string, Set<string>>();
let longestName = 3;

function deletions(name: string): Set<string> {
  return new Set(Array.from(name, (_, i) => name.slice(0, i) + name.slice(i + 1)));
}

for (const station of stationData.directory) {
  const fullName = normalize(station.name);
  const shortName = fullName.replace(/ (?:jn|junction)$/, "");
  for (const name of new Set([fullName, shortName])) {
    if (!name) continue;
    longestName = Math.max(longestName, name.split(" ").length);
    const codes = DIRECTORY_NAMES.get(name) ?? [];
    codes.push(station.code);
    DIRECTORY_NAMES.set(name, codes);
    if (name.length < 5 || !/^[a-z ]+$/.test(name)) continue;
    for (const key of deletions(name)) {
      const names = TYPO_NAMES.get(key) ?? new Set<string>();
      names.add(name);
      TYPO_NAMES.set(key, names);
    }
  }
}

function differsByOneEdit(phrase: string, name: string): boolean {
  if (levenshtein(phrase, name) === 1) return true;
  if (phrase.length !== name.length) return false;
  const i = [...phrase].findIndex((letter, index) => letter !== name[index]);
  return i >= 0 && i + 1 < phrase.length && phrase[i] === name[i + 1] &&
    phrase[i + 1] === name[i] && phrase.slice(i + 2) === name.slice(i + 2);
}

function directoryTypos(phrase: string): string[] {
  if (phrase.length < 4 || !/^[a-z ]+$/.test(phrase)) return [];
  const nearby = new Set(TYPO_NAMES.get(phrase));
  for (const key of deletions(phrase)) {
    if (DIRECTORY_NAMES.has(key)) nearby.add(key);
    for (const name of TYPO_NAMES.get(key) ?? []) nearby.add(name);
  }
  return [...nearby].filter(name => differsByOneEdit(phrase, name))
    .flatMap(name => DIRECTORY_NAMES.get(name) ?? []);
}

const CURATED_CODES = new Set(stationData.stations.map(s => s.code));

/** Joins letter-by-letter spelling ("p n b e") into one token so station codes can be spoken. */
function joinSpelledLetters(tokens: string[]): string[] {
  const out: string[] = [];
  let buf = "";
  for (const t of tokens) {
    if (/^[a-z]$/.test(t)) buf += t;
    else {
      if (buf) out.push(buf);
      buf = "";
      out.push(t);
    }
  }
  if (buf) out.push(buf);
  return out;
}

/**
 * Scores every station against the utterance and returns plausible candidates, best first.
 * Matches names, aliases, local-script spellings and station codes against the same record.
 */
export function matchStations(text: string, opts: { excludeOrigin?: boolean } = {}): StationCandidate[] {
  const tokens = joinSpelledLetters(tokenize(text));
  if (!tokens.length) return [];
  const grams: { text: string; words: number }[] = [];
  const exact: { code: string; score: number }[] = [];
  const typoPhrases: string[] = [];
  for (let size = 1; size <= Math.min(tokens.length, longestName); size++) {
    for (let i = 0; i + size <= tokens.length; i++) {
      const name = tokens.slice(i, i + size).join(" ");
      if (size === 1 && NOT_A_STATION.has(name)) continue;
      // Restrict fuzzy directory lookup to station-only input or an explicit
      // destination. Passenger words like "child" can resemble a station name.
      if (size === tokens.length || ["to", "for", "तक", "को", "ke", "ko"].includes(tokens[i - 1])) {
        typoPhrases.push(name);
      }
      if (size <= 3) grams.push({ text: phonetic(name), words: size });
      for (const code of DIRECTORY_NAMES.get(name) ?? []) {
        exact.push({ code, score: 1 + 0.06 * (size - 1) });
      }
    }
  }
  const best = new Map<string, number>();

  const bump = (code: string, score: number) => {
    if (score > (best.get(code) ?? 0)) best.set(code, score);
  };

  for (const { code, score } of exact) bump(code, score);
  for (const alias of PREPARED) {
    for (const g of grams) {
      if (g.words !== alias.words) continue;
      const sim = similarity(g.text, alias.text);
      // A clear multi-word match ("patna junction") beats a shorter shared alias ("patna").
      bump(alias.station.code, sim >= 0.9 ? sim + 0.06 * (alias.words - 1) : sim);
    }
  }

  // A standalone code is explicit, including short codes such as SC.
  // In a sentence, only accept curated codes to avoid mistaking common words for codes.
  const standalone = tokens.length === 1 ? byCode(tokens[0].toUpperCase()) : undefined;
  if (standalone && !NOT_A_STATION.has(tokens[0]) && !(opts.excludeOrigin && standalone.code === ORIGIN.code)) {
    return [{ station: standalone, score: 1 }];
  }
  for (const token of tokens) {
    const code = token.toUpperCase();
    if (token.length >= 3 && CURATED_CODES.has(code) && !NOT_A_STATION.has(token)) bump(code, 1);
  }

  // Preserve exact matches and curated aliases. A unique nationwide typo
  // can be accepted automatically, and equally likely results stay tied.
  if (![...best].some(([code, score]) => score >= 1 && !(opts.excludeOrigin && code === ORIGIN.code))) {
    for (const phrase of typoPhrases) {
      const score = 0.88 + 0.03 * (phrase.split(" ").length - 1);
      for (const code of directoryTypos(phrase)) bump(code, score);
    }
  }

  return [...best.entries()]
    .filter(([code, score]) => score >= MIN_MATCH && !(opts.excludeOrigin && code === ORIGIN.code))
    .map(([code, score]) => ({ station: byCode(code)!, score: Math.round(score * 100) / 100 }))
    .sort((a, b) => b.score - a.score);
}

export type StationDecision =
  | { kind: "none" }
  | { kind: "sure"; station: Station }
  | { kind: "choose"; options: Station[]; reason: "ambiguous" | "low-confidence" };

/** Decides whether the heard station is certain, or the passenger must pick between options. */
export function decideStation(candidates: StationCandidate[]): StationDecision {
  if (!candidates.length) return { kind: "none" };
  const top = candidates[0];
  const tied = candidates.filter((c) => top.score - c.score <= TIE_MARGIN);
  if (tied.length > 1) return { kind: "choose", options: tied.slice(0, 3).map((c) => c.station), reason: "ambiguous" };
  if (top.score < CONFIRM_BELOW) {
    const options = candidates.slice(0, 2).map((c) => c.station);
    return { kind: "choose", options, reason: "low-confidence" };
  }
  return { kind: "sure", station: top.station };
}
