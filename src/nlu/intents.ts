import type { HelpTopic, Lang } from "../types";
import stationInfo from "../data/stationInfo.json";

// Each list holds single tokens; PHRASES hold multi-word expressions matched on the normalised string.
const YES = ["haan", "han", "ha", "haa", "hanji", "ji", "theek", "thik", "thick", "sahi", "yes", "yeah", "ok", "okay", "correct", "right",
  "हाँ", "हां", "हा", "जी", "ठीक", "सही", "हँ", "হ্যাঁ", "হাঁ", "ঠিক", "হ্যা", "ହଁ", "ହଁ", "ଠିକ", "ஆம்", "ஆமா", "சரி", "aamaa", "aama", "sari", "seri", "hya"];
const NO = ["nahi", "nahin", "nai", "na", "naa", "no", "nope", "galat", "wrong", "नहीं", "नही", "ना", "गलत", "না", "ভুল", "ନା", "ନାହିଁ", "ଭୁଲ", "இல்லை", "illa", "illai", "venda", "வேண்டாம்"];
const CANCEL = ["cancel", "radd", "रद्द", "বাতিল", "ବାତିଲ", "ரத்து", "kensal"];
const CANCEL_PHRASES = ["band karo", "बंद करो", "khatam karo", "खत्म करो", "rehne do", "रहने दो"];
const PAUSE = ["ruko", "rukiye", "rukie", "ruk", "wait", "pause", "रुको", "रुकिए", "रुकीं", "থামো", "দাঁড়ান", "ରୁହ", "ରୁହନ୍ତୁ", "காத்திரு", "nillu", "நில்லு"];
const RESTART_PHRASES = ["phir se", "fir se", "shuru se", "start again", "new ticket", "naya ticket", "फिर से", "शुरू से", "नया टिकट", "নতুন টিকিট", "ନୂଆ ଟିକେଟ", "புதிய டிக்கெட்", "restart"];
const REPEAT = ["dobara", "dubara", "dobaara", "दोबारा", "दुबारा", "repeat", "meendum", "மீண்டும்", "ଆଉଥରେ"];
const REPEAT_PHRASES = ["kya bola", "kya kaha", "kya boli", "phir bolo", "fir bolo", "phir se bolo", "fir se bolo", "phir se boliye", "fir se boliye",
  "क्या बोला", "क्या कहा", "फिर बोलो", "फिर से बोलो", "फिर से बोलिए", "abar bolun", "abar bolo", "আবার বলুন", "আবার বলো", "say again", "say that again", "pardon"];

const LANG_NAMES: Record<Lang, string[]> = {
  hi: ["hindi", "हिंदी", "हिन्दी", "হিন্দি", "ହିନ୍ଦୀ", "இந்தி", "ஹிந்தி"],
  bho: ["bhojpuri", "भोजपुरी"],
  bn: ["bangla", "bengali", "bangali", "बांग्ला", "बंगाली", "বাংলা", "বাংলায়"],
  or: ["odia", "oriya", "ओड़िया", "उड़िया", "ଓଡ଼ିଆ", "ଓଡିଆ", "ଓଡ଼ିଆରେ"],
  ta: ["tamil", "तमिल", "তামিল", "ତାମିଲ", "தமிழ்", "தமிழில்"],
  en: ["english", "angrezi", "angreji", "अंग्रेजी", "अंग्रेज़ी", "ইংরেজি", "ଇଂରାଜୀ", "ஆங்கிலம்"],
};
const SWITCH_CUES = ["mein", "me", "mai", "में", "bolo", "boliye", "बोलो", "बोलिए", "speak", "language", "bhasha", "भाषा", "ভাষায়", "ଭାଷାରେ", "மொழியில்", "pesu", "பேசு"];

const HELP_KEYWORDS = stationInfo.keywords as Record<Exclude<HelpTopic, "unknown">, string[]>;

const has = (tokens: string[], list: string[]) => tokens.some((t) => list.includes(t));
const hasPhrase = (norm: string, list: string[]) => list.some((p) => ` ${norm} `.includes(` ${p} `));

export function detectIntents(tokens: string[], norm: string) {
  return {
    yes: has(tokens, YES),
    no: has(tokens, NO),
    cancel: has(tokens, CANCEL) || hasPhrase(norm, CANCEL_PHRASES),
    pause: has(tokens, PAUSE),
    restart: hasPhrase(norm, RESTART_PHRASES),
    repeat: has(tokens, REPEAT) || hasPhrase(norm, REPEAT_PHRASES),
  };
}

/** "Tamil mein bolo", "speak English", "বাংলায় বলুন" -> target language. A bare language name also counts. */
export function detectLangSwitch(tokens: string[]): Lang | undefined {
  for (const [lang, names] of Object.entries(LANG_NAMES) as [Lang, string[]][]) {
    if (!has(tokens, names)) continue;
    if (tokens.length <= 2 || has(tokens, SWITCH_CUES)) return lang;
  }
  return undefined;
}

/** Which station-help topic a question is about ("platform kahan hai?", "toilet kahan hai?"). */
export function detectHelpTopic(tokens: string[], norm: string): HelpTopic | undefined {
  const QUESTION = ["kahan", "kaha", "kidhar", "where", "kothay", "kothai", "kouthi", "enge", "कहाँ", "कहां", "किधर", "কোথায়", "କେଉଁଠି", "எங்கே", "எங்க", "hai", "है", "kya", "क्या"];
  for (const [topic, words] of Object.entries(HELP_KEYWORDS) as [Exclude<HelpTopic, "unknown">, string[]][]) {
    if (has(tokens, words)) return topic;
  }
  return has(tokens, QUESTION) || norm.split(" ").length >= 3 ? "unknown" : undefined;
}
