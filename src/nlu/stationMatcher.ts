import stationData from "../data/stations.json";
import type { Station, StationCandidate } from "../types";
import { normalize, phonetic, similarity, tokenize } from "./normalize";

export const STATIONS: Station[] = stationData.stations;
export const ORIGIN: Station = STATIONS.find((s) => s.code === stationData.origin)!;
export const COMMON_CODES: string[] = stationData.common;

export const byCode = (code: string): Station | undefined => STATIONS.find((s) => s.code === code);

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

const PREPARED: PreparedAlias[] = STATIONS.flatMap((station) =>
  [...new Set([station.name, ...station.aliases].map((a) => phonetic(normalize(a))))]
    .filter((text) => [...text].length >= 3)
    .map((text) => ({ station, text, words: text.split(" ").length })),
);

/** All 1–3 word windows of the utterance, phonetically folded. */
function windows(tokens: string[]): string[] {
  const out: string[] = [];
  for (let size = 1; size <= 3; size++) {
    for (let i = 0; i + size <= tokens.length; i++) {
      const slice = tokens.slice(i, i + size);
      if (size === 1 && NOT_A_STATION.has(slice[0])) continue;
      out.push(phonetic(slice.join(" ")));
    }
  }
  return out;
}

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
  const grams = windows(tokens);
  const best = new Map<string, number>();

  const bump = (code: string, score: number) => {
    if (score > (best.get(code) ?? 0)) best.set(code, score);
  };

  for (const alias of PREPARED) {
    for (const g of grams) {
      const gWords = g.split(" ").length;
      if (Math.abs(gWords - alias.words) > 0) continue;
      const sim = similarity(g, alias.text);
      // A clear multi-word match ("patna junction") beats a shorter shared alias ("patna").
      bump(alias.station.code, sim >= 0.9 ? sim + 0.06 * (alias.words - 1) : sim);
    }
  }

  // Station codes spoken or typed directly, e.g. "PNBE".
  for (const t of tokens) {
    if (t.length < 3 || NOT_A_STATION.has(t)) continue;
    const st = STATIONS.find((s) => s.code.toLowerCase() === t);
    if (st) bump(st.code, 1);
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
