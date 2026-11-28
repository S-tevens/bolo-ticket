// Spoken number words, 1–10, across the six kiosk languages (romanised + native script).
const WORDS: Record<number, string[]> = {
  1: ["ek", "ekta", "one", "एक", "এক", "একটা", "eka", "ଏକ", "onnu", "ondru", "oru", "ஒன்று", "ஒன்னு", "ஒரு"],
  2: ["do", "doh", "du", "dui", "duita", "two", "दो", "दू", "দুই", "দুটো", "ଦୁଇ", "rendu", "irandu", "இரண்டு", "ரெண்டு"],
  3: ["teen", "tin", "tini", "three", "तीन", "তিন", "তিনটে", "ତିନି", "moonu", "munu", "moondru", "மூன்று", "மூணு"],
  4: ["char", "chaar", "chari", "four", "चार", "চার", "ଚାରି", "naalu", "nalu", "naangu", "நான்கு", "நாலு"],
  5: ["panch", "paanch", "pancha", "five", "पांच", "पाँच", "পাঁচ", "ପାଞ୍ଚ", "anju", "ainthu", "ஐந்து", "அஞ்சு"],
  6: ["chhe", "chhah", "chhoy", "chha", "six", "छह", "छः", "छे", "ছয়", "ଛଅ", "aaru", "ஆறு"],
  7: ["saat", "sat", "sata", "seven", "सात", "সাত", "ସାତ", "ezhu", "ஏழு"],
  8: ["aath", "aat", "atha", "eight", "आठ", "আট", "ଆଠ", "ettu", "எட்டு"],
  9: ["nau", "noy", "nine", "नौ", "নয়", "ନଅ", "onbathu", "ஒன்பது"],
  10: ["das", "dosh", "dasa", "ten", "दस", "দশ", "ଦଶ", "pathu", "பத்து"],
};

const LOOKUP = new Map<string, number>();
for (const [n, words] of Object.entries(WORDS)) for (const w of words) LOOKUP.set(w, Number(n));

/** Returns the number a single token stands for, or undefined. Handles digits and number words. */
export function toNumber(token: string): number | undefined {
  if (/^\d{1,2}$/.test(token)) {
    const n = Number(token);
    return n > 0 && n <= 20 ? n : undefined;
  }
  // Tamil/Bengali often glue a classifier to the number: "மூன்று பேர்", "দুজন" -> strip "জন"/"jon"/"jan".
  const stripped = token.replace(/(জন|jon|jan|jana|ଜଣ|பேர்)$/u, "");
  return LOOKUP.get(token) ?? (stripped !== token ? LOOKUP.get(stripped) : undefined);
}
