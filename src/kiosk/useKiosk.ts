// Connects the pure kiosk state machine to speech, timers and metrics.
import { useCallback, useEffect, useRef, useState } from "react";
import { config } from "../config";
import { metrics, type OrderSummary } from "../metrics/metricsStore";
import { speech, type RecognitionError } from "../speech/speechService";
import type { Lang } from "../types";
import { initialState, step, type KioskEvent, type KioskState, type PayMethod } from "./kioskMachine";

export type VoiceMode = "idle" | "listening" | "speaking";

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
  const [, setVoicesVersion] = useState(0);
  useEffect(() => speech.onVoicesChanged(() => setVoicesVersion((v) => v + 1)), []);

  // Help questions after the ticket belong to the finished session, so they never open a new one.
  const beginSession = () => {
    if (ref.current.screen !== "ticket") metrics.begin(ref.current.lang);
  };

  const dispatch = useCallback(async (e: KioskEvent, opts: { listenAfter?: boolean } = {}) => {
    const r = step(ref.current, e);
    ref.current = r.state;
    setState(r.state);
    metrics.record(r.metrics, r.state.lang, summary(r.state));
    if (!r.say.length) return;
    const token = ++speakToken.current;
    setMode("speaking");
    await speech.speak(r.say.join(" "), r.state.lang);
    if (token !== speakToken.current) return; // a newer line or a mic press interrupted this one
    setMode("idle");
    if (opts.listenAfter) listenRef.current();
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
    speech.listen(ref.current.lang, {
      onInterim: setInterim,
      onResult: (r) => {
        setInterim(r.text);
        void dispatch({ type: "utterance", text: r.text, confidence: r.confidence });
      },
      onError: (err) => {
        if (err === "no-speech") void dispatch({ type: "noSpeech" });
        else if (err !== "aborted") setMicIssue(err);
      },
      onEnd: () => setMode((m) => (m === "listening" ? "idle" : m)),
    });
  }, [dispatch]);
  listenRef.current = listen;

  /** Push-to-talk. On the welcome screen the press also starts a session and plays the greeting. */
  const micTap = useCallback(() => {
    if (mode === "listening") {
      speech.stopListening();
      return;
    }
    beginSession();
    metrics.record(["tap"], ref.current.lang);
    if (ref.current.screen === "welcome") void dispatch({ type: "start" }, { listenAfter: true });
    else listen();
  }, [dispatch, listen, mode]);

  /** Station-helper text input: same parser, same flow, flagged in metrics. */
  const helperSubmit = useCallback(
    (text: string) => {
      if (!text.trim()) return;
      beginSession();
      if (ref.current.screen === "welcome") {
        ref.current = step(ref.current, { type: "start" }).state;
      }
      setInterim(text);
      void dispatch({ type: "utterance", text, confidence: 1, viaHelper: true });
    },
    [dispatch],
  );

  const tapEvent = useCallback(
    (e: KioskEvent) => {
      beginSession();
      speech.stopListening();
      void dispatch(e);
    },
    [dispatch],
  );

  // Silence handling: prompt once after silenceMs, then clear the session after resetMs more.
  useEffect(() => {
    if (mode !== "idle" || state.screen === "welcome" || state.screen === "payment") return;
    const wait = state.paused ? 120000 : state.screen === "ticket" || state.silencePrompted ? config.resetMs : config.silenceMs;
    const id = window.setTimeout(() => void dispatch({ type: "silence" }), wait);
    return () => window.clearTimeout(id);
  }, [state, mode, dispatch]);

  return {
    state,
    mode,
    interim,
    micIssue,
    clearMicIssue: () => setMicIssue(null),
    voiceAvailable: speech.hasVoice(state.lang),
    canRecognize: speech.canRecognize(),
    micTap,
    helperSubmit,
    chooseStation: (code: string) => tapEvent({ type: "chooseStation", code }),
    setCounts: (adults: number, children: number) => tapEvent({ type: "setCounts", adults, children }),
    setTotal: (total: number) => tapEvent({ type: "setTotal", total }),
    confirmYes: () => tapEvent({ type: "confirmYes" }),
    confirmNo: () => tapEvent({ type: "confirmNo" }),
    choosePay: (method: PayMethod) => tapEvent({ type: "choosePay", method }),
    paid: () => tapEvent({ type: "paid" }),
    cancel: () => tapEvent({ type: "cancel" }),
    newTicket: () => {
      speech.stopSpeaking();
      void dispatch({ type: "reset" });
    },
    setLang: (lang: Lang) => {
      setMicIssue((m) => (m === "language-not-supported" ? null : m));
      void dispatch({ type: "setLang", lang });
    },
  };
}

export type Kiosk = ReturnType<typeof useKiosk>;
