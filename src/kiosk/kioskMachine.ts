// Pure dialogue logic for the kiosk: (state, event) -> (new state, lines to speak, metric events).
// No browser APIs here, so the whole conversation can be unit-tested.
import type { ServerTicket } from "../api";
import stationInfo from "../data/stationInfo.json";
import { fareFor, formatDate, newTicketNumber, trainsFor } from "../domain";
import { localName, t, type PhraseKey, type Vars } from "../i18n/prompts";
import { normalize, phonetic, similarity, tokenize } from "../nlu/normalize";
import { parse } from "../nlu/parser";
import { byCode, COMMON_CODES, decideStation, ORIGIN } from "../nlu/stationMatcher";
import type { Lang, Order, Parsed, Station } from "../types";

export type Screen = "welcome" | "order" | "confirm" | "payment" | "ticket";
export type Pending = null | "destination" | "which" | "count" | "split" | "change";
export type PayMethod = "upi" | "cash";

export interface KioskState {
  screen: Screen;
  pending: Pending;
  choices: string[];
  choiceReason: "ambiguous" | "low-confidence" | "fallback" | null;
  order: Order;
  lang: Lang;
  failures: number;
  showTrains: boolean;
  paused: boolean;
  silencePrompted: boolean;
  payMethod: PayMethod | null;
  ticketNo: string | null;
  /** Signature from the API for the ticket QR code; null when the ticket was issued offline. */
  ticketSig: string | null;
  issuedTicket: ServerTicket | null;
  heard: string;
  kioskLine: string;
  helpAnswer: string | null;
}

export type KioskEvent =
  | { type: "utterance"; text: string; confidence: number; viaHelper?: boolean }
  | { type: "start" }
  | { type: "chooseStation"; code: string }
  | { type: "setCounts"; adults: number; children: number }
  | { type: "setTotal"; total: number }
  | { type: "confirmYes" }
  | { type: "confirmNo" }
  | { type: "choosePay"; method: PayMethod }
  /** Payment done. `ticket` comes from the API; without it (offline) a local demo number is used. */
  | { type: "paid"; ticket?: ServerTicket }
  | { type: "setLang"; lang: Lang }
  | { type: "noSpeech" }
  | { type: "silence" }
  | { type: "cancel" }
  | { type: "reset" };

export type MetricEvent = "turn" | "correction" | "failure" | "confirmed" | "ticket" | "cancelled" | "timeout" | "helper" | "tap";

export interface StepResult {
  state: KioskState;
  say: string[];
  metrics: MetricEvent[];
  /** True when the kiosk just asked a question the passenger should answer by voice (hands-free mode). */
  listen: boolean;
}

/** Recognition confidence below this (when nothing useful was parsed) counts as "unclear". */
export const LOW_CONFIDENCE = 0.6;
/** After this many unclear attempts, show common destinations as big cards. */
export const MAX_FAILURES = 2;

export function initialState(lang: Lang = "hi"): KioskState {
  return {
    screen: "welcome",
    pending: null,
    choices: [],
    choiceReason: null,
    order: { cls: "GEN", day: "today" },
    lang,
    failures: 0,
    showTrains: false,
    paused: false,
    silencePrompted: false,
    payMethod: null,
    ticketNo: null,
    ticketSig: null,
    issuedTicket: null,
    heard: "",
    kioskLine: t("welcome", lang),
    helpAnswer: null,
  };
}

// ---------- helpers ----------

/** Hands-free: listen again only after a spoken question on the order or read-back screen. */
export function expectsAnswer(s: KioskState, say: string[]): boolean {
  return say.length > 0 && !s.paused && (s.screen === "order" || s.screen === "confirm");
}

class Out {
  say: string[] = [];
  metrics: MetricEvent[] = [];
  constructor(public s: KioskState) {}
  line(key: PhraseKey, vars?: Vars) {
    const text = t(key, this.s.lang, vars);
    this.say.push(text);
    this.s.kioskLine = this.say.join(" ");
  }
  raw(text: string) {
    this.say.push(text);
    this.s.kioskLine = this.say.join(" ");
  }
  done(): StepResult {
    return { state: this.s, say: this.say, metrics: this.metrics, listen: expectsAnswer(this.s, this.say) };
  }
}

const UPI_WORDS = ["upi", "qr", "scan", "phonepe", "gpay", "paytm", "online", "यूपीआई", "স্ক্যান", "ସ୍କାନ", "ஸ்கேன்"];
const CASH_WORDS = ["cash", "nakad", "nagad", "naqad", "rokda", "paisa", "नकद", "नगद", "कैश", "নগদ", "ক্যাশ", "ନଗଦ", "பணம்", "ரொக்கம்", "panam"];
const DONE_WORDS = ["bas", "dhanyavad", "dhanyawad", "shukriya", "thanks", "thank", "nothing", "बस", "धन्यवाद", "शुक्रिया", "ধন্যবাদ", "ଧନ୍ୟବାଦ", "நன்றி", "nandri"];
const ORDINALS: Record<string, number> = { pehla: 0, pahla: 0, first: 0, "पहला": 0, ek: 0, one: 0, doosra: 1, dusra: 1, second: 1, "दूसरा": 1, do: 1, two: 1 };

/** Pick between the stations on screen using words that tell them apart ("Junction" vs "Patliputra"). */
export function pickChoice(text: string, choices: Station[]): Station | undefined {
  const tokens = tokenize(text).map(phonetic);
  for (const tok of tokens) if (tok in ORDINALS && choices[ORDINALS[tok]]) return choices[ORDINALS[tok]];
  const wordsOf = (s: Station) => new Set([s.name, ...s.aliases].flatMap((a) => normalize(a).split(" ")).map(phonetic));
  const sets = choices.map(wordsOf);
  let best: { station: Station; score: number } | undefined;
  choices.forEach((station, i) => {
    const distinct = [...sets[i]].filter((w) => w.length >= 3 && !sets.some((other, j) => j !== i && other.has(w)));
    for (const tok of tokens) for (const w of distinct) {
      const score = similarity(tok, w);
      if (score >= 0.75 && (!best || score > best.score)) best = { station, score };
    }
  });
  return best?.station ?? pickByFullName(tokens, choices);
}

/** Minimum similarity, and lead over the runner-up, for a typo-tolerant whole-name pick. */
const FULL_NAME_MIN = 0.8;
const FULL_NAME_LEAD = 0.08;

/**
 * Fallback when no single word tells the options apart, e.g. "Patna Junction" vs "Patliputra Junction":
 * both share "patna" and "junction", so compare the whole phrase instead. Tolerates typos and mishearings
 * ("patna juction"), and only picks when one option clearly wins.
 */
function pickByFullName(tokens: string[], choices: Station[]): Station | undefined {
  const scored = choices.map((station) => {
    let score = 0;
    for (const name of [station.name, ...station.aliases]) {
      const words = normalize(name).split(" ").map(phonetic);
      if (words.length < 2 || words.length > tokens.length) continue;
      const target = words.join(" ");
      for (let i = 0; i + words.length <= tokens.length; i++) {
        score = Math.max(score, similarity(tokens.slice(i, i + words.length).join(" "), target));
      }
    }
    return { station, score };
  });
  scored.sort((a, b) => b.score - a.score);
  const [top, next] = scored;
  if (top && top.score >= FULL_NAME_MIN && top.score - (next?.score ?? 0) >= FULL_NAME_LEAD) return top.station;
  return undefined;
}

/** Apply counts from an utterance to the order. Returns true if anything changed. */
function applyCounts(order: Order, p: Parsed, pending: Pending): boolean {
  const before = JSON.stringify([order.total, order.adults, order.children]);
  if (pending === "split" && order.total !== undefined) {
    if (p.allAdults) {
      order.adults = order.total;
      order.children = 0;
    } else if (p.adults !== undefined || p.children !== undefined) {
      if (p.adults !== undefined && p.children !== undefined) {
        order.adults = p.adults;
        order.children = p.children;
      } else if (p.adults !== undefined) {
        order.adults = Math.min(p.adults, order.total);
        order.children = order.total - order.adults;
      } else {
        order.children = Math.min(p.children!, order.total);
        order.adults = order.total - order.children;
      }
    } else if (p.numbers.length >= 2) {
      order.adults = p.numbers[0];
      order.children = p.numbers[1];
    } else if (p.numbers.length === 1 && p.numbers[0] <= order.total) {
      order.adults = p.numbers[0];
      order.children = order.total - p.numbers[0];
    }
    if (order.adults !== undefined && order.children !== undefined) order.total = order.adults + order.children;
  } else if (p.adults !== undefined || p.children !== undefined) {
    order.adults = p.adults ?? 0;
    order.children = p.children ?? 0;
    order.total = order.adults + order.children;
  } else if (p.total !== undefined || (pending === "count" && p.numbers.length)) {
    order.total = p.total ?? p.numbers[0];
    // One passenger needs no adult/child question.
    order.adults = order.total === 1 ? 1 : undefined;
    order.children = order.total === 1 ? 0 : undefined;
    if (p.allAdults) {
      order.adults = order.total;
      order.children = 0;
    }
  }
  return before !== JSON.stringify([order.total, order.adults, order.children]);
}

/** Apply a destination from an utterance. Returns true if the destination state changed. */
function applyDestination(s: KioskState, p: Parsed, lowConfidence: boolean): boolean {
  if (s.pending === "which" && s.choices.length) {
    const picked = pickChoice(p.text, s.choices.map((c) => byCode(c)!));
    if (picked) {
      s.order.dest = picked;
      s.choices = [];
      s.choiceReason = null;
      return true;
    }
  }
  const decision = decideStation(p.destinations);
  if (decision.kind === "none") return false;
  if (decision.kind === "sure" && !lowConfidence) {
    s.order.dest = decision.station;
    s.choices = [];
    s.choiceReason = null;
  } else {
    const options = decision.kind === "sure" ? [decision.station, ...p.destinations.slice(1, 2).map((c) => c.station)] : decision.options;
    if (options.length === 1) {
      // Only one plausible station: take it — the read-back before payment lets the passenger correct it.
      s.order.dest = options[0];
      s.choices = [];
      s.choiceReason = null;
      return true;
    }
    s.order.dest = undefined;
    s.choices = options.map((o) => o.code);
    s.choiceReason = decision.kind === "choose" ? decision.reason : "low-confidence";
  }
  return true;
}

/** Ask the next missing thing, or move to the read-back. One question at a time. */
function askNext(o: Out) {
  const s = o.s;
  const { order } = s;
  s.screen = s.screen === "welcome" ? "order" : s.screen;
  if (!order.dest) {
    if (s.choices.length) {
      s.pending = "which";
      const [a, b] = s.choices.map((c) => localName(byCode(c)!, s.lang));
      if (s.choiceReason === "fallback") o.line("showCards");
      else o.line("askWhich", { a, b: b ?? "" });
    } else {
      s.pending = "destination";
      o.line("askDestination");
    }
  } else if (order.total === undefined) {
    s.pending = "count";
    o.line("askCount");
  } else if (order.adults === undefined || order.children === undefined) {
    s.pending = "split";
    o.line("askSplit", { total: order.total });
  } else {
    s.screen = "confirm";
    s.pending = null;
    readBack(o);
  }
}

function readBack(o: Out) {
  const s = o.s;
  const { order } = s;
  const fare = fareFor(order);
  o.line("confirm", {
    from: localName(ORIGIN, s.lang),
    to: localName(order.dest!, s.lang),
    date: `${t(order.timePref === "tonight" ? "tonight" : order.day, s.lang)}, ${formatDate(order.day, s.lang)}`,
    adults: order.adults ?? 0,
    children: order.children ?? 0,
    cls: t(order.cls === "GEN" ? "classGEN" : "classSL", s.lang),
    fare: fare.total,
  });
  o.line("noSeat");
  if (s.showTrains) o.line("trainsShown");
}

function fail(o: Out) {
  const s = o.s;
  s.failures += 1;
  o.metrics.push("failure");
  o.line("noise");
  if (s.failures >= MAX_FAILURES && !s.order.dest && s.screen !== "confirm") {
    s.choices = [...COMMON_CODES];
    s.choiceReason = "fallback";
    s.pending = "which";
    o.line("showCards");
  }
}

function answerHelp(o: Out, p: Parsed) {
  const s = o.s;
  const train = trainsFor(s.order.dest?.code, s.order.timePref, s.order.day)[0];
  const topic = p.helpTopic ?? "unknown";
  if (topic === "platform") {
    if (train) o.line("platformAnswer", { train: `${train.number} ${train.name}`, platform: train.platform, time: train.departs });
    else o.line("infoMissing");
  } else if (topic === "late") {
    if (train) o.line("lateAnswer");
    else o.line("infoMissing");
  } else if (topic !== "unknown") {
    const info = (stationInfo.topics as Record<string, Record<string, string>>)[topic];
    o.raw(info?.[s.lang] ?? info?.hi ?? t("infoMissing", s.lang));
  } else {
    o.line("infoMissing");
  }
  s.helpAnswer = o.s.kioskLine;
}

function reset(s: KioskState): KioskState {
  return { ...initialState(s.lang) };
}

// ---------- main transition ----------

export function step(prev: KioskState, e: KioskEvent): StepResult {
  // Work on a copy so React state stays immutable.
  const s: KioskState = { ...prev, order: { ...prev.order }, choices: [...prev.choices], silencePrompted: false };
  const o = new Out(s);

  switch (e.type) {
    case "start": {
      s.screen = "order";
      s.paused = false;
      o.line("welcome");
      return o.done();
    }

    case "setLang": {
      s.lang = e.lang;
      o.metrics.push("tap");
      if (s.screen === "welcome") o.line("welcome");
      else {
        o.line("langSwitched");
        repeatQuestion(o);
      }
      return o.done();
    }

    case "cancel": {
      const r = reset(s);
      const out = new Out(r);
      out.metrics.push("cancelled");
      out.line("cancelled");
      return out.done();
    }

    case "reset": {
      const r = reset(s);
      return { state: r, say: [], metrics: [], listen: false };
    }

    case "silence": {
      if (prev.silencePrompted || s.screen === "ticket") {
        const r = reset(s);
        return { state: r, say: [], metrics: s.screen === "ticket" ? [] : ["timeout"], listen: false };
      }
      o.line("silence");
      // Keep the open question on screen: "I'm listening, speak. Patna Junction or Patliputra?"
      if (s.screen === "order") askNext(o);
      s.silencePrompted = true;
      return o.done();
    }

    case "noSpeech": {
      if (s.screen === "ticket" || s.screen === "payment") return o.done();
      fail(o);
      return o.done();
    }

    case "chooseStation": {
      const st = byCode(e.code);
      if (!st) return o.done();
      o.metrics.push("tap");
      s.order.dest = st;
      s.choices = [];
      s.choiceReason = null;
      s.failures = 0;
      if (prev.screen === "confirm") o.metrics.push("correction");
      askNext(o);
      return o.done();
    }

    case "setCounts": {
      o.metrics.push("tap");
      s.order.adults = e.adults;
      s.order.children = e.children;
      s.order.total = e.adults + e.children;
      askNext(o);
      return o.done();
    }

    case "setTotal": {
      o.metrics.push("tap");
      s.order.total = e.total;
      s.order.adults = e.total === 1 ? 1 : undefined;
      s.order.children = e.total === 1 ? 0 : undefined;
      askNext(o);
      return o.done();
    }

    case "confirmYes": {
      o.metrics.push("tap", "confirmed");
      s.screen = "payment";
      s.pending = null;
      o.line("payPrompt");
      return o.done();
    }

    case "confirmNo": {
      o.metrics.push("tap");
      s.pending = "change";
      o.line("askChange");
      return o.done();
    }

    case "choosePay": {
      o.metrics.push("tap");
      s.payMethod = e.method;
      return o.done();
    }

    case "paid": {
      s.screen = "ticket";
      s.ticketNo = e.ticket?.id ?? newTicketNumber();
      s.ticketSig = e.ticket?.sig ?? null;
      s.issuedTicket = e.ticket ?? null;
      o.metrics.push("ticket");
      o.line("paid");
      const train = trainsFor(s.order.dest?.code, s.order.timePref, s.order.day)[0];
      if (train) o.line("ticketReady", { train: `${train.number} ${train.name}`, platform: train.platform, time: train.departs });
      else o.line("ticketReadyNoTrain");
      o.line("helpPrompt");
      return o.done();
    }

    case "utterance":
      return handleUtterance(o, prev, e);
  }
}

function repeatQuestion(o: Out) {
  const s = o.s;
  if (s.screen === "welcome") return;
  if (s.screen === "order") askNext(o);
  else if (s.screen === "confirm") readBack(o);
  else if (s.screen === "payment") o.line("payPrompt");
  else if (s.screen === "ticket") o.line("helpPrompt");
}

function handleUtterance(o: Out, prev: KioskState, e: Extract<KioskEvent, { type: "utterance" }>): StepResult {
  const s = o.s;
  const p = parse(e.text);
  s.heard = e.text;
  s.paused = false;
  o.metrics.push("turn");
  if (e.viaHelper) o.metrics.push("helper");

  // Commands that work on every screen.
  if (p.cancel) return step(prev, { type: "cancel" });
  // "Kya bola?" must win over "phir se" (start again), since "phir se bolo" means "say it again".
  if (p.repeat) {
    if (s.screen === "welcome") s.screen = "order";
    repeatQuestion(o);
    if (!o.say.length) o.line("askDestination");
    return o.done();
  }
  if (p.restart) {
    const r = new Out(reset(s));
    r.s.screen = "order";
    r.metrics.push("cancelled");
    r.line("welcome");
    return r.done();
  }
  if (p.pause) {
    s.paused = true;
    o.line("paused");
    return o.done();
  }
  if (p.switchLang) {
    s.lang = p.switchLang;
    o.line("langSwitched");
    repeatQuestion(o);
    return o.done();
  }
  // Reply in the language most of the passenger's words were in.
  if (p.detectedLang && p.detectedLang !== s.lang) s.lang = p.detectedLang;

  if (s.screen === "ticket") {
    if (p.no || DONE_WORDS.some((w) => tokenize(e.text).includes(w))) {
      const r = new Out(reset(s));
      r.line("goodbye");
      return r.done();
    }
    answerHelp(o, p);
    return o.done();
  }

  if (s.screen === "payment") {
    const toks = tokenize(e.text);
    if (toks.some((w) => UPI_WORDS.includes(w))) s.payMethod = "upi";
    else if (toks.some((w) => CASH_WORDS.includes(w))) s.payMethod = "cash";
    o.line("payPrompt");
    return o.done();
  }

  const lowConfidence = !e.viaHelper && e.confidence > 0 && e.confidence < LOW_CONFIDENCE;
  const inConfirm = s.screen === "confirm";

  if (p.cls === "SL") o.line("onlyGeneral");
  if (p.day) s.order.day = p.day;
  if (p.timePref) s.order.timePref = p.timePref;
  if (p.wantsTrains) s.showTrains = true;

  const destChanged = applyDestination(s, p, lowConfidence);
  const countsChanged = applyCounts(s.order, p, s.pending);
  const progressed = destChanged || countsChanged || !!p.day || !!p.timePref || !!p.cls;

  if (inConfirm) {
    if (destChanged || countsChanged) {
      // "Nahi, teen log": keep everything else, change only what was said, then read back again.
      o.metrics.push("correction");
      s.screen = "order";
      askNext(o);
      return o.done();
    }
    if (p.yes && !p.no) {
      o.metrics.push("confirmed");
      s.screen = "payment";
      s.pending = null;
      o.line("payPrompt");
      return o.done();
    }
    if (p.no) {
      s.pending = "change";
      o.line("askChange");
      return o.done();
    }
    if (progressed) {
      readBack(o);
      return o.done();
    }
    fail(o);
    return o.done();
  }

  if (!progressed) {
    fail(o);
    return o.done();
  }
  s.failures = 0;
  askNext(o);
  return o.done();
}
