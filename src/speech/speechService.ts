// Speech in/out behind one small interface. Today it uses the browser's Web Speech API (no keys);
// a cloud or on-device provider can replace BrowserSpeech without touching the kiosk UI.
import { LANGS, type Lang } from "../types";
import { canRecordAudio, WisprListener } from "./wisprSpeech";

export interface RecognitionResult {
  text: string;
  confidence: number; // 0..1, or 0 when the engine doesn't report one
  alternatives: string[];
}

export type RecognitionError = "not-allowed" | "no-speech" | "language-not-supported" | "network" | "unsupported" | "aborted" | "other";

export interface ListenHandlers {
  onInterim: (text: string) => void;
  onResult: (r: RecognitionResult) => void;
  onError: (e: RecognitionError) => void;
  onEnd: () => void;
}

export interface SpeechProvider {
  canRecognize(): boolean;
  hasVoice(lang: Lang): boolean;
  listen(lang: Lang, h: ListenHandlers): void;
  stopListening(): void;
  /** Abort a superseded recording without delivering its late results. */
  cancelListening(): void;
  speak(text: string, lang: Lang): Promise<void>;
  stopSpeaking(): void;
  /** Notifies when the available voices change (browsers load them asynchronously). */
  onVoicesChanged(cb: () => void): () => void;
}

const bcp47 = (lang: Lang) => LANGS.find((l) => l.code === lang)?.bcp47 ?? "hi-IN";

// Minimal typings for the (still prefixed in Chrome) SpeechRecognition API.
interface SRAlternative { transcript: string; confidence: number }
interface SRResult { isFinal: boolean; length: number; [i: number]: SRAlternative }
interface SREvent { resultIndex: number; results: { length: number; [i: number]: SRResult } }
interface SR {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  onresult: ((e: SREvent) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}
type SRCtor = new () => SR;

function recognitionCtor(): SRCtor | undefined {
  const w = window as unknown as { SpeechRecognition?: SRCtor; webkitSpeechRecognition?: SRCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
}

export class BrowserSpeech implements SpeechProvider {
  private rec: SR | null = null;
  private listenTimer: ReturnType<typeof setTimeout> | undefined;
  private finishSpeech: (() => void) | null = null;
  private voices: SpeechSynthesisVoice[] = [];
  private voiceListeners = new Set<() => void>();

  constructor() {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const load = () => {
      this.voices = window.speechSynthesis.getVoices();
      this.voiceListeners.forEach((cb) => cb());
    };
    load();
    window.speechSynthesis.addEventListener?.("voiceschanged", load);
  }

  onVoicesChanged(cb: () => void) {
    this.voiceListeners.add(cb);
    return () => {
      this.voiceListeners.delete(cb);
    };
  }

  canRecognize() {
    return typeof window !== "undefined" && window.isSecureContext !== false && !!recognitionCtor();
  }

  private voiceFor(lang: Lang): SpeechSynthesisVoice | undefined {
    const code = bcp47(lang).toLowerCase();
    const base = code.split("-")[0];
    return (
      this.voices.find((v) => v.lang.toLowerCase().replace("_", "-") === code) ??
      this.voices.find((v) => v.lang.toLowerCase().startsWith(base))
    );
  }

  hasVoice(lang: Lang) {
    return !!this.voiceFor(lang);
  }

  listen(lang: Lang, h: ListenHandlers) {
    const Ctor = recognitionCtor();
    if (!Ctor) {
      h.onError("unsupported");
      h.onEnd();
      return;
    }
    this.cancelListening();
    const rec = new Ctor();
    this.rec = rec;
    rec.lang = bcp47(lang);
    rec.interimResults = true;
    rec.continuous = false;
    rec.maxAlternatives = 3;
    let delivered = false;
    const active = () => this.rec === rec;
    const detach = () => {
      if (this.listenTimer) clearTimeout(this.listenTimer);
      this.listenTimer = undefined;
      rec.onresult = rec.onerror = rec.onend = null;
      if (active()) this.rec = null;
    };
    rec.onresult = (e) => {
      if (!active() || delivered) return;
      let interim = "";
      const finals: string[] = [];
      const alternatives: string[] = [];
      let confidence = 0;
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i];
        if (res.isFinal) {
          finals.push(res[0].transcript.trim());
          confidence = res[0].confidence ?? 0;
          for (let a = 0; a < res.length; a++) alternatives.push(res[a].transcript);
        } else interim += res[0].transcript;
      }
      if (finals.length) {
        delivered = true;
        // Detach first: callbacks can immediately start TTS or another recording.
        detach();
        try { rec.abort(); } catch { /* Already ended. */ }
        h.onResult({ text: finals.join(" "), confidence, alternatives });
        h.onEnd();
      } else if (interim) h.onInterim(interim);
    };
    rec.onerror = (e) => {
      if (!active()) return;
      delivered = true;
      const known: RecognitionError[] = ["not-allowed", "no-speech", "language-not-supported", "network", "aborted"];
      const err = e.error === "service-not-allowed" ? "not-allowed" : (known.find(k => k === e.error) ?? "other");
      detach();
      try { rec.abort(); } catch { /* Already ended. */ }
      h.onError(err);
      h.onEnd();
    };
    rec.onend = () => {
      if (!active()) return;
      detach();
      if (!delivered) h.onError("no-speech");
      h.onEnd();
    };
    // Some engines never deliver onend after a service failure.
    this.listenTimer = setTimeout(() => {
      if (!active()) return;
      detach();
      try { rec.abort(); } catch { /* Already ended. */ }
      h.onError("no-speech");
      h.onEnd();
    }, 20000);
    try {
      rec.start();
    } catch {
      detach();
      h.onError("other");
      h.onEnd();
    }
  }

  stopListening() {
    try { this.rec?.stop(); } catch { this.cancelListening(); }
  }

  cancelListening() {
    if (this.listenTimer) clearTimeout(this.listenTimer);
    this.listenTimer = undefined;
    const rec = this.rec;
    this.rec = null;
    if (!rec) return;
    rec.onresult = rec.onerror = rec.onend = null;
    try { rec.abort(); } catch { /* Nothing is recording. */ }
  }

  speak(text: string, lang: Lang): Promise<void> {
    if (typeof window === "undefined" || !("speechSynthesis" in window) || !text) return Promise.resolve();
    const voice = this.voiceFor(lang);
    if (!voice) return Promise.resolve(); // no voice for this language: the line stays on screen instead
    return new Promise((resolve) => {
      this.stopSpeaking();
      const u = new SpeechSynthesisUtterance(text);
      u.voice = voice;
      u.lang = voice.lang;
      u.rate = 0.95;
      // Guard against browsers that never fire onend.
      let fallback: ReturnType<typeof setTimeout>;
      const done = () => {
        clearTimeout(fallback);
        if (this.finishSpeech === done) this.finishSpeech = null;
        u.onend = u.onerror = null;
        resolve();
      };
      this.finishSpeech = done;
      fallback = setTimeout(done, Math.min(20000, 1500 + text.length * 90));
      u.onend = u.onerror = done;
      try { window.speechSynthesis.speak(u); } catch { done(); }
    });
  }

  stopSpeaking() {
    this.finishSpeech?.();
    if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
  }
}

export type Engine = "browser" | "wispr";

/**
 * The kiosk's speech: browser text-to-speech always, and listening through either the browser or the
 * Wispr Flow API (via our server). Wispr is switched on only when the server reports a key. After two
 * failed Wispr calls in a row it falls back to the browser for the rest of the visit.
 */
class KioskSpeech implements SpeechProvider {
  private browser = new BrowserSpeech();
  private wispr = new WisprListener();
  private engineName: Engine = "browser";
  private failures = 0;
  private listeners = new Set<() => void>();

  get engine(): Engine {
    return this.engineName;
  }

  setEngine(engine: Engine) {
    if (engine === "wispr" && !canRecordAudio()) engine = "browser";
    if (engine === this.engineName) return;
    this.cancelListening();
    this.engineName = engine;
    this.failures = 0;
    this.listeners.forEach((cb) => cb());
  }

  onEngineChange(cb: () => void) {
    this.listeners.add(cb);
    return () => {
      this.listeners.delete(cb);
    };
  }

  canRecognize() {
    return this.engineName === "wispr" ? canRecordAudio() : this.browser.canRecognize();
  }
  hasVoice(lang: Lang) {
    return this.browser.hasVoice(lang);
  }
  listen(lang: Lang, h: ListenHandlers) {
    this.cancelListening();
    if (this.engineName !== "wispr") return this.browser.listen(lang, h);
    this.wispr.listen(
      lang,
      {
        ...h,
        onResult: (r) => {
          this.failures = 0;
          h.onResult(r);
        },
      },
      () => {
        this.failures += 1;
        if (this.failures >= 2) this.setEngine("browser");
      },
    );
  }
  stopListening() {
    this.browser.stopListening();
    this.wispr.stopListening();
  }
  cancelListening() {
    this.browser.cancelListening();
    this.wispr.abort();
  }
  speak(text: string, lang: Lang) {
    return this.browser.speak(text, lang);
  }
  stopSpeaking() {
    this.browser.stopSpeaking();
  }
  onVoicesChanged(cb: () => void) {
    return this.browser.onVoicesChanged(cb);
  }
}

export const speech = new KioskSpeech();
