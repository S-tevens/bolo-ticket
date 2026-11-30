// Connects the pure kiosk state machine to speech, timers and metrics.
import { useCallback, useEffect, useRef, useState } from "react";
import { config } from "../config";
import { metrics, type OrderSummary } from "../metrics/metricsStore";
import { api } from "../api";
import { bestTranscript } from "../nlu/alternatives";
import { earcon } from "../speech/earcons";
import { speech, type RecognitionError } from "../speech/speechService";
import type { Lang } from "../types";
import { initialState, step, type KioskEvent, type KioskState, type PayMethod } from "./kioskMachine";

export type VoiceMode = "idle" | "listening" | "processing" | "speaking";

/** One line of the on-screen conversation log. Kept in memory only, never stored or sent anywhere. */
export interface Turn {
  id: number;
  who: "kiosk" | "passenger";
  text: string;
  viaHelper?: boolean;
}
const MAX_TURNS = 8;
/** Hands-free listening stops after this many silent attempts in a row; the passenger taps the mic instead. */
export const MAX_AUTO_MISSES = 2;
const AUTO_KEY = "bolo.autoListen";

function loadAuto(): boolean {
  try {
    return window.localStorage.getItem(AUTO_KEY) !== "off";
  } catch {
    return true;
  }
}

const summary = (s: KioskState): OrderSummary | undefined =>
  s.order.dest
    ? { dest: s.order.dest.code, adults: s.order.adults ?? 0, children: s.order.children ?? 0, cls: s.order.cls, day: s.order.day }
    : undefined;

export function useKiosk() {
  const [state, setState] = useState<KioskState>(() => initialState(config.defaultLang));
  const ref = useRef(state);
  const [mode, setMode] = useState<VoiceMode>("idle");
  const [interim, setInterim] = useState("");
  const [micIssue, setMicIssue] = useState<RecognitionError | null>(() => (speech.canRecognize() ? null : "unsupported"));
  const speakToken = useRef(0);
  const listenRef = useRef<() => void>(() => {});
  const [autoListen, setAutoListenState] = useState(loadAuto);
  const autoRef = useRef(autoListen);
  const missesRef = useRef(0);
  const micIssueRef = useRef(micIssue);
  micIssueRef.current = micIssue;
  const [turns, setTurns] = useState<Turn[]>([]);
  const turnId = useRef(0);
  useEffect(() => () => {
    speakToken.current++;
    speech.cancelListening();
    speech.stopSpeaking();
  }, []);
  const [, setVoicesVersion] = useState(0);
  useEffect(() => speech.onVoicesChanged(() => setVoicesVersion((v) => v + 1)), []);
  // The listening engine can change (Wispr switched on at startup, or back to the browser after failures).
  const [engine, setEngineState] = useState(speech.engine);
  useEffect(
    () =>
      speech.onEngineChange(() => {
        setEngineState(speech.engine);
        if (speech.canRecognize()) setMicIssue((m) => (m === "unsupported" ? null : m));
      }),
    [],
  );

  // Help questions after the ticket belong to the finished session, so they never open a new one.
  const beginSession = () => {
    if (ref.current.screen !== "ticket") metrics.begin(ref.current.lang);
  };

  const dispatch = useCallback(async (e: KioskEvent, opts: { listenAfter?: boolean } = {}) => {
    const prevScreen = ref.current.screen;
    const r = step(ref.current, e);
    ref.current = r.state;
    setState(r.state);
    metrics.record(r.metrics, r.state.lang, summary(r.state));
    setTurns((old) => {
      let next = r.state.screen === "welcome" && prevScreen !== "welcome" ? [] : old;
      if (e.type === "utterance") next = [...next, { id: ++turnId.current, who: "passenger", text: e.text, viaHelper: e.viaHelper }];
      if (r.say.length) next = [...next, { id: ++turnId.current, who: "kiosk", text: r.say.join(" ") }];
      return next.slice(-MAX_TURNS);
    });
    const listenAfter =
      opts.listenAfter ??
      (autoRef.current && r.listen && missesRef.current < MAX_AUTO_MISSES && !micIssueRef.current && speech.canRecognize());
    if (!r.say.length) return;
    speech.cancelListening();
    const token = ++speakToken.current;
    setMode("speaking");
    await speech.speak(r.say.join(" "), r.state.lang);
    if (token !== speakToken.current) return; // a newer line or a mic press interrupted this one
    setMode("idle");
    if (listenAfter) listenRef.current();
  }, []);

  const listen = useCallback(() => {
    if (!speech.canRecognize()) {
      setMicIssue("unsupported");
      return;
    }
    speech.stopSpeaking();
    speakToken.current++;
    setInterim("");
    setMode("listening");
    earcon("start");
    speech.listen(ref.current.lang, {
      onInterim: (text) => { setInterim(text); if (text === "…") setMode("processing"); },
      onResult: (r) => {
        setMode("idle");
        missesRef.current = 0;
        // Use a lower-ranked guess when it's clearly more useful ("patliputra" over "pat lee putra").
        const text = bestTranscript(r.text, r.alternatives);
        setInterim(text);
        void dispatch({ type: "utterance", text, confidence: r.confidence });
      },
      onError: (err) => {
        if (err === "no-speech") {
          missesRef.current += 1;
          void dispatch({ type: "noSpeech" });
        }
        else if (err !== "aborted") {
          micIssueRef.current = err;
          setMicIssue(err);
          setMode("idle");
        }
      },
      onEnd: () => {
        earcon("end");
        setMode((m) => (m === "listening" || m === "processing" ? "idle" : m));
      },
    });
  }, [dispatch]);
  listenRef.current = listen;

  /** Push-to-talk. On the welcome screen the press also starts a session and plays the greeting. */
  const micTap = useCallback(() => {
    if (mode === "processing") { speech.cancelListening(); setMode("idle"); return; }
    if (mode === "listening") {
      speech.stopListening();
      return;
    }
    beginSession();
    missesRef.current = 0;
    metrics.record(["tap"], ref.current.lang);
    if (ref.current.screen === "welcome") void dispatch({ type: "start" }, { listenAfter: true });
    else listen();
  }, [dispatch, listen, mode]);

  /** Station-helper text input: same parser, same flow, flagged in metrics. */
  const helperSubmit = useCallback(
    (text: string) => {
      if (!text.trim()) return;
      speech.cancelListening();
      speakToken.current++;
      speech.stopSpeaking();
      beginSession();
      if (ref.current.screen === "welcome") {
        ref.current = step(ref.current, { type: "start" }).state;
      }
      setInterim(text);
      // The helper is typing, so don't open the mic after the reply.
      void dispatch({ type: "utterance", text, confidence: 1, viaHelper: true }, { listenAfter: false });
    },
    [dispatch],
  );

  const tapEvent = useCallback(
    (e: KioskEvent) => {
      beginSession();
      speech.cancelListening();
      void dispatch(e);
    },
    [dispatch],
  );

  // Payment done: ask the API to issue the ticket (server fare, booking ID, signed QR). If the API can't be
  // reached within a few seconds, issue an offline demo ticket so the passenger is never stuck.
  const [issuing, setIssuing] = useState(false);
  const issuingRef = useRef(false);
  const issueAndShowTicket = useCallback(async () => {
    const { order, payMethod, lang, screen } = ref.current;
    if (issuingRef.current || screen !== "payment" || !order.dest) return;
    issuingRef.current = true;
    setIssuing(true);
    beginSession();
    speech.cancelListening();
    const issued = await api.issueTicket({
      dest: order.dest.code,
      adults: order.adults ?? 0,
      children: order.children ?? 0,
      day: order.day,
      payMethod: payMethod ?? "upi",
      lang,
    });
    issuingRef.current = false;
    setIssuing(false);
    if (ref.current.screen !== "payment") return; // cancelled while waiting
    void dispatch({ type: "paid", ticket: issued ?? undefined });
  }, [dispatch]);

  // Silence handling: prompt once after silenceMs, then clear the session after resetMs more.
  useEffect(() => {
    if (mode !== "idle" || state.screen === "welcome" || state.screen === "payment") return;
    // Give passengers time to inspect or print their issued ticket before clearing it.
    const wait = state.paused || state.screen === "ticket" ? 120000 : state.silencePrompted ? config.resetMs : config.silenceMs;
    const id = window.setTimeout(() => void dispatch({ type: "silence" }), wait);
    return () => window.clearTimeout(id);
  }, [state, mode, dispatch]);

  return {
    state,
    mode,
    turns,
    autoListen,
    setAutoListen: (on: boolean) => {
      autoRef.current = on;
      missesRef.current = 0;
      setAutoListenState(on);
      try {
        window.localStorage.setItem(AUTO_KEY, on ? "on" : "off");
      } catch {
        // private mode: the toggle still works for this visit
      }
    },
    /** Hands-free listening gave up after repeated silence: show a "tap the mic" hint. */
    autoStopped: autoListen && missesRef.current >= MAX_AUTO_MISSES,
    interim,
    micIssue,
    clearMicIssue: () => { micIssueRef.current = null; setMicIssue(null); },
    voiceAvailable: speech.hasVoice(state.lang),
    /** Which speech-to-text engine is listening: the browser's, or Wispr via the API. */
    engine,
    canRecognize: speech.canRecognize(),
    micTap,
    helperSubmit,
    chooseStation: (code: string) => tapEvent({ type: "chooseStation", code }),
    setCounts: (adults: number, children: number) => tapEvent({ type: "setCounts", adults, children }),
    setTotal: (total: number) => tapEvent({ type: "setTotal", total }),
    confirmYes: () => tapEvent({ type: "confirmYes" }),
    confirmNo: () => tapEvent({ type: "confirmNo" }),
    choosePay: (method: PayMethod) => tapEvent({ type: "choosePay", method }),
    paid: issueAndShowTicket,
    /** True while the API is issuing the ticket (the "payment received" button waits). */
    issuing,
    cancel: () => tapEvent({ type: "cancel" }),
    newTicket: () => {
      speech.cancelListening();
      speech.stopSpeaking();
      missesRef.current = 0;
      void dispatch({ type: "reset" });
    },
    setLang: (lang: Lang) => {
      setMicIssue((m) => (m === "language-not-supported" ? null : m));
      void dispatch({ type: "setLang", lang });
    },
  };
}

export type Kiosk = ReturnType<typeof useKiosk>;
