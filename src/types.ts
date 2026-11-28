export type Lang = "hi" | "bho" | "bn" | "or" | "ta" | "en";

export const LANGS: { code: Lang; native: string; english: string; bcp47: string }[] = [
  { code: "hi", native: "हिंदी", english: "Hindi", bcp47: "hi-IN" },
  { code: "bho", native: "भोजपुरी", english: "Bhojpuri", bcp47: "hi-IN" },
  { code: "bn", native: "বাংলা", english: "Bengali", bcp47: "bn-IN" },
  { code: "or", native: "ଓଡ଼ିଆ", english: "Odia", bcp47: "or-IN" },
  { code: "ta", native: "தமிழ்", english: "Tamil", bcp47: "ta-IN" },
  { code: "en", native: "English", english: "English", bcp47: "en-IN" },
];

export type TicketClass = "GEN" | "SL";
export type TravelDay = "today" | "tomorrow";
export type TimePref = "now" | "tonight" | "morning";

export interface Station {
  code: string;
  name: string;
  state: string;
  km: number;
  city?: string;
  aliases: string[];
}

export interface Train {
  number: string;
  name: string;
  departs: string;
  platform: string;
  stops: string[];
}

export interface StationCandidate {
  station: Station;
  score: number;
}

export type HelpTopic = "platform" | "late" | "toilet" | "water" | "enquiry" | "food" | "exit" | "unknown";

export interface Parsed {
  text: string;
  detectedLang: Lang | null;
  destinations: StationCandidate[];
  total?: number;
  adults?: number;
  children?: number;
  allAdults: boolean;
  numbers: number[];
  cls?: TicketClass;
  day?: TravelDay;
  timePref?: TimePref;
  wantsTrains: boolean;
  yes: boolean;
  no: boolean;
  cancel: boolean;
  pause: boolean;
  restart: boolean;
  /** "Kya bola?", "dobara boliye": say the last question again. */
  repeat: boolean;
  switchLang?: Lang;
  helpTopic?: HelpTopic;
}

export interface Order {
  dest?: Station;
  total?: number;
  adults?: number;
  children?: number;
  cls: TicketClass;
  day: TravelDay;
  timePref?: TimePref;
}
