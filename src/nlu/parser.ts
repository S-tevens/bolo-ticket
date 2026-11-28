import type { Lang, Parsed, TicketClass, TimePref, TravelDay } from "../types";
import { normalize, tokenize } from "./normalize";
import { toNumber } from "./numbers";
import { matchStations } from "./stationMatcher";
import { detectHelpTopic, detectIntents, detectLangSwitch } from "./intents";

const PERSON = ["log", "logon", "logo", "aadmi", "admi", "jan", "jana", "jon", "people", "person", "persons", "passenger", "passengers",
  "ticket", "tickets", "tikat", "टिकट", "लोग", "आदमी", "जन", "জন", "লোক", "টিকিট", "ଜଣ", "ଲୋକ", "ଟିକେଟ", "பேர்", "peru", "per", "டிக்கெட்", "ticketu"];
const ADULT = ["bade", "bada", "bado", "badon", "bare", "adult", "adults", "big", "बड़े", "बड़ा", "बड़", "बडे", "বড়", "বড়ো", "ବଡ଼", "ବଡ", "பெரியவர்", "பெரியவர்கள்", "periyavar", "periyavargal"];
const CHILD = ["bachche", "bacche", "bachcha", "baccha", "bachchi", "child", "children", "kid", "kids", "बच्चे", "बच्चा", "बच्ची", "বাচ্চা", "শিশু", "ପିଲା", "ଶିଶୁ", "குழந்தை", "குழந்தைகள்", "kuzhandhai", "pilla", "pila"];
const ALL = ["sab", "sabhi", "saare", "all", "both", "dono", "सब", "सभी", "दोनों", "সব", "সবাই", "ସମସ୍ତେ", "ସବୁ", "எல்லாரும்", "எல்லோரும்", "ellarum"];
const NO_CHILD = ["koi bachcha nahi", "bachcha nahi", "no children", "no child", "कोई बच्चा नहीं", "बच्चा नहीं", "কোনো বাচ্চা নেই", "ପିଲା ନାହାନ୍ତି", "குழந்தை இல்லை"];

const GENERAL = ["general", "genral", "jenral", "janral", "unreserved", "जनरल", "सामान्य", "জেনারেল", "সাধারণ", "ଜେନେରାଲ", "ସାଧାରଣ", "பொது", "ஜெனரல்"];
const SLEEPER = ["sleeper", "slipar", "स्लीपर", "স্লিপার", "ସ୍ଲିପର", "ஸ்லீப்பர்"];

const TODAY = ["aaj", "abhi", "today", "now", "आज", "अभी", "আজ", "এখন", "ଆଜି", "ଏବେ", "இன்று", "இப்போ", "indru", "ippo"];
const TONIGHT = ["raat", "rat", "tonight", "night", "रात", "रात्रि", "রাতে", "রাত", "ରାତି", "இரவு", "iravu"];
const TOMORROW = ["kal", "kaal", "kalh", "tomorrow", "कल", "काल्ह", "আগামীকাল", "কাল", "କାଲି", "kali", "நாளை", "naalai", "nalai"];
const MORNING = ["subah", "subha", "bhore", "morning", "सुबह", "भोरे", "সকাল", "সকালে", "ସକାଳ", "ସକାଳେ", "காலை", "kaalai"];
const TRAIN = ["gaadi", "gadi", "train", "trains", "rail", "गाड़ी", "गाडी", "ट्रेन", "ট্রেন", "গাড়ি", "ଟ୍ରେନ", "ଗାଡ଼ି", "ரயில்", "வண்டி", "rayil"];

// Function words used to guess which language a (possibly romanised, possibly mixed) sentence is in.
const LANG_MARKERS: Record<Lang, string[]> = {
  hi: ["ke", "liye", "jaana", "jana", "hai", "kahan", "wali", "wala", "mein", "kitne", "bade", "bachche", "chahiye", "dijiye", "nahi", "haan", "log", "se", "aur", "do", "teen"],
  bho: ["ba", "bani", "baani", "bate", "jaye", "jaaye", "ketna", "hamra", "hamar", "rauwa", "kahwan", "du", "aa", "jaib", "chahi", "baa"],
  bn: ["jabo", "jaben", "kothay", "ami", "amra", "dui", "tin", "ta", "achhe", "hobe", "theke", "debo", "din", "ekta", "duto", "jon"],
  or: ["jibi", "jibe", "jibu", "kouthi", "mu", "ame", "tini", "jana", "achhi", "dia", "pain", "ku", "eka"],
  ta: ["venum", "vendum", "ponum", "poganum", "rendu", "moonu", "illa", "sari", "enga", "oru", "peru", "ku", "kku", "naan", "naanga"],
  en: ["to", "want", "go", "people", "please", "tonight", "tomorrow", "for", "two", "three", "adults", "children", "need", "ticket", "tickets", "the", "and"],
};

const BHOJPURI_DEVANAGARI = ["बा", "बानी", "बाटे", "जाए", "केतना", "हमरा", "हमार", "रउआ", "कहवाँ", "दू", "जाईब", "चाहीं"];

function detectLanguage(text: string, tokens: string[]): Lang | null {
  if (/[஀-௿]/.test(text)) return "ta";
  if (/[଀-୿]/.test(text)) return "or";
  if (/[ঀ-৿]/.test(text)) return "bn";
  if (/[ऀ-ॿ]/.test(text)) return tokens.some((t) => BHOJPURI_DEVANAGARI.includes(t)) ? "bho" : "hi";
  const scores = (Object.keys(LANG_MARKERS) as Lang[]).map((lang) => ({
    lang,
    score: tokens.filter((t) => LANG_MARKERS[lang].includes(t)).length,
  }));
  scores.sort((a, b) => b.score - a.score);
  // Need a clear winner with at least two marker words, otherwise keep the current language.
  if (scores[0].score >= 2 && scores[0].score > scores[1].score) return scores[0].lang;
  return null;
}

/** Is one of `list` within `span` tokens after position i? ("do bade", "teen log", "இரண்டு பேர்") */
const near = (tokens: string[], i: number, list: string[], span = 1) =>
  tokens.slice(i + 1, i + 1 + span).some((t) => list.includes(t));

/** Turns one spoken (or typed) request into structured slots and intents. */
export function parse(text: string): Parsed {
  const norm = normalize(text);
  const tokens = tokenize(text);
  const has = (list: string[]) => tokens.some((t) => list.includes(t));

  let total: number | undefined;
  let adults: number | undefined;
  let children: number | undefined;
  const numbers: number[] = [];

  tokens.forEach((tok, i) => {
    const n = toNumber(tok);
    if (n === undefined) return;
    numbers.push(n);
    if (near(tokens, i, CHILD)) children = n;
    else if (near(tokens, i, ADULT)) adults = n;
    else if (near(tokens, i, PERSON, 2)) total = n;
  });
  // A lone number with no qualifier ("do Patna", "teen") is the passenger total.
  if (total === undefined && adults === undefined && children === undefined && numbers.length === 1) total = numbers[0];
  if (total === undefined && adults !== undefined) total = adults + (children ?? 0);
  if (adults === undefined && total !== undefined && children !== undefined && children <= total) adults = total - children;
  if (adults !== undefined && children === undefined && total !== undefined && adults <= total) children = total - adults;

  const allAdults = (has(ALL) && (has(ADULT) || has(PERSON) || tokens.length <= 2)) || NO_CHILD.some((p) => norm.includes(p));

  let cls: TicketClass | undefined;
  if (has(SLEEPER)) cls = "SL";
  else if (has(GENERAL)) cls = "GEN";

  let day: TravelDay | undefined;
  if (has(TOMORROW)) day = "tomorrow";
  else if (has(TODAY) || has(TONIGHT)) day = "today";

  let timePref: TimePref | undefined;
  if (has(TONIGHT)) timePref = "tonight";
  else if (has(MORNING)) timePref = "morning";
  else if (tokens.some((t) => ["abhi", "now", "अभी", "এখন", "ଏବେ", "இப்போ", "ippo"].includes(t))) timePref = "now";

  const intents = detectIntents(tokens, norm);
  const switchLang = detectLangSwitch(tokens);

  return {
    text,
    detectedLang: detectLanguage(text, tokens),
    destinations: switchLang ? [] : matchStations(text, { excludeOrigin: true }),
    total,
    adults,
    children,
    allAdults,
    numbers,
    cls,
    day,
    timePref,
    wantsTrains: has(TRAIN) || timePref !== undefined,
    ...intents,
    switchLang,
    helpTopic: detectHelpTopic(tokens, norm),
  };
}
