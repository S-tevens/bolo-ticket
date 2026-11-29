// Speech engines return a few guesses for each phrase. The first is the engine's favourite, but for
// station names and Indian-language numbers a lower guess is often the one we can actually use.
import { parse } from "./parser";
import type { Parsed } from "../types";

/** How much a parsed guess gives the kiosk to work with. Higher is better. */
export function usefulness(p: Parsed): number {
  let score = 0;
  const top = p.destinations[0];
  if (top) score += 1 + top.score; // a recognised station is the most valuable thing
  if (p.total !== undefined || p.adults !== undefined || p.children !== undefined || p.allAdults) score += 1;
  if (p.yes !== p.no) score += 1; // a clear yes or a clear no, not both
  if (p.cancel || p.pause || p.restart || p.repeat || p.switchLang) score += 1;
  if (p.day || p.timePref) score += 0.5;
  if (p.cls) score += 0.25;
  if (p.helpTopic && p.helpTopic !== "unknown") score += 0.75;
  return score;
}

/**
 * Pick the guess to act on. The engine's first guess wins ties, and a later guess must be clearly
 * more useful (not just marginally), so we don't override a good first guess on noise.
 */
export function bestTranscript(first: string, alternatives: string[] = []): string {
  const seen = new Set<string>();
  const options = [first, ...alternatives].map((s) => s.trim()).filter((s) => s && !seen.has(s.toLowerCase()) && seen.add(s.toLowerCase()));
  if (options.length <= 1) return options[0] ?? first;
  const firstScore = usefulness(parse(options[0]));
  let best = { text: options[0], score: firstScore };
  for (const text of options.slice(1)) {
    const score = usefulness(parse(text));
    if (score >= best.score + 0.5) best = { text, score };
  }
  return best.text;
}
