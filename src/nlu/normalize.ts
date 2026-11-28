// Text normalisation shared by the parser and the station matcher.

const DIGIT_BLOCKS = [0x0966 /* Devanagari */, 0x09e6 /* Bengali */, 0x0b66 /* Odia */, 0x0be6 /* Tamil */];

/** Convert Indic digits (०-९, ০-৯, ୦-୯, ௦-௯) to ASCII digits. */
export function asciiDigits(text: string): string {
  let out = "";
  for (const ch of text) {
    const cp = ch.codePointAt(0)!;
    const block = DIGIT_BLOCKS.find((b) => cp >= b && cp <= b + 9);
    out += block !== undefined ? String(cp - block) : ch;
  }
  return out;
}

/** Lower-case, unify digits, strip punctuation, collapse whitespace. Keeps all Indic letters and marks. */
export function normalize(text: string): string {
  return asciiDigits(text.normalize("NFC"))
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function tokenize(text: string): string[] {
  const n = normalize(text);
  return n ? n.split(" ") : [];
}

/**
 * Light phonetic folding for romanised words so accent/spelling variants meet:
 * "Muzzafarpur" ~ "mujaffarpur", "Bhubaneshwar" ~ "bhuvaneswar", "Patana" ~ "patna".
 * Only touches Latin text; Indic scripts are compared as-is.
 */
export function phonetic(word: string): string {
  if (!/^[a-z0-9 ]+$/.test(word)) return word;
  return word
    .replace(/z/g, "j")
    .replace(/w/g, "v")
    .replace(/ph/g, "f")
    .replace(/sh/g, "s")
    .replace(/ee/g, "i")
    .replace(/oo/g, "u")
    .replace(/([bcdgjkpt])h+/g, "$1")
    .replace(/(.)\1+/g, "$1");
}

/** Plain Levenshtein edit distance (iterative, two rows). */
export function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  const A = [...a];
  const B = [...b];
  if (!A.length) return B.length;
  if (!B.length) return A.length;
  let prev = Array.from({ length: B.length + 1 }, (_, i) => i);
  for (let i = 1; i <= A.length; i++) {
    const cur = [i];
    for (let j = 1; j <= B.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (A[i - 1] === B[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[B.length];
}

/** 1.0 = identical, 0 = nothing in common. */
export function similarity(a: string, b: string): number {
  const len = Math.max([...a].length, [...b].length);
  if (!len) return 1;
  return 1 - levenshtein(a, b) / len;
}
