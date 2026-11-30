import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BrowserSpeech } from "../src/speech/speechService";

class FakeRecognition {
  static instances: FakeRecognition[] = [];
  lang = ""; interimResults = false; continuous = false; maxAlternatives = 1;
  onresult: ((event: any) => void) | null = null;
  onerror: ((event: any) => void) | null = null;
  onend: (() => void) | null = null;
  start = vi.fn(); stop = vi.fn(); abort = vi.fn();
  constructor() { FakeRecognition.instances.push(this); }
}
const handlers = () => ({ onInterim: vi.fn(), onResult: vi.fn(), onError: vi.fn(), onEnd: vi.fn() });
const finalEvent = { resultIndex: 0, results: [{ isFinal: true, length: 1, 0: { transcript: "two adults to Ranchi", confidence: .9 } }] };

beforeEach(() => {
  vi.useFakeTimers();
  FakeRecognition.instances = [];
  vi.stubGlobal("window", { SpeechRecognition: FakeRecognition, isSecureContext: true, speechSynthesis: { getVoices: () => [{ lang: "en-IN" }], addEventListener: vi.fn(), cancel: vi.fn(), speak: vi.fn() } });
  vi.stubGlobal("SpeechSynthesisUtterance", class { onend: (() => void) | null = null; onerror: (() => void) | null = null; constructor(public text: string) {} });
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

describe("speech session recovery", () => {
  it("ignores late events from a superseded recognition session", () => {
    const speech = new BrowserSpeech(); const old = handlers(); const current = handlers();
    speech.listen("en", old); const first = FakeRecognition.instances[0];
    const lateResult = first.onresult!; const lateEnd = first.onend!;
    speech.listen("en", current);
    lateResult(finalEvent); lateEnd();
    expect(old.onResult).not.toHaveBeenCalled();
    FakeRecognition.instances[1].onresult!(finalEvent);
    expect(current.onResult).toHaveBeenCalledOnce();
    expect(current.onEnd).toHaveBeenCalledOnce();
  });
  it("does not deliver a cancelled microphone result after helper input takes over", () => {
    const speech = new BrowserSpeech(); const h = handlers(); speech.listen("en", h);
    const late = FakeRecognition.instances[0].onresult!; speech.cancelListening(); late(finalEvent);
    expect(h.onResult).not.toHaveBeenCalled();
    expect(FakeRecognition.instances[0].abort).toHaveBeenCalled();
  });
  it("recovers if an engine never signals completion", () => {
    const speech = new BrowserSpeech(); const h = handlers(); speech.listen("en", h);
    vi.advanceTimersByTime(20000);
    expect(h.onError).toHaveBeenCalledWith("no-speech"); expect(h.onEnd).toHaveBeenCalledOnce();
    vi.advanceTimersByTime(20000); expect(h.onEnd).toHaveBeenCalledOnce();
  });
  it("settles interrupted speech immediately rather than waiting for the watchdog", async () => {
    const speech = new BrowserSpeech(); const done = vi.fn();
    const promise = speech.speak("hello", "en").then(done);
    speech.stopSpeaking(); await promise;
    expect(done).toHaveBeenCalledOnce(); expect(vi.getTimerCount()).toBe(0);
  });
});
