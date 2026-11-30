import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ConversationLog } from "../components/ConversationLog";
import { HelperInput } from "../components/HelperInput";
import { SlotChips } from "../components/SlotChips";
import { StepBar } from "../components/StepBar";
import { StatusBanner } from "../components/StatusBanner";
import { Bi, LanguageBar, MicButton } from "../components/ui";
import { TrainIcon } from "../components/icons";
import { ORIGIN } from "../nlu/stationMatcher";
import { changedJourneyFields, type JourneyField } from "./journeyChanges";
import { t, type PhraseKey } from "../i18n/prompts";
import { ClarifyPanel } from "./screens/ClarifyPanel";
import { ConfirmScreen, SampleTrains } from "./screens/ConfirmScreen";
import { PaymentScreen } from "./screens/PaymentScreen";
import { TicketScreen } from "./screens/TicketScreen";
import { WelcomeScreen } from "./screens/WelcomeScreen";
import { useKiosk } from "./useKiosk";

interface KioskPageProps {
  /** When shown inside the machine view: zoom back out to the machine. */
  onExit?: () => void;
  /** Increments when the passenger pressed the machine's mic module: start listening right away. */
  micRequest?: number;
  /** Reports the issued ticket number (or null) so the machine can show a ticket in its tray. */
  onTicket?: (ticketNo: string | null) => void;
}

const LARGE_KEY = "bolo.largeText";
function useLargeText(): [boolean, (on: boolean) => void] {
  const [on, setOn] = useState(() => {
    try {
      return window.localStorage.getItem(LARGE_KEY) === "on";
    } catch {
      return false;
    }
  });
  useEffect(() => {
    document.documentElement.classList.toggle("large-text", on);
    try {
      window.localStorage.setItem(LARGE_KEY, on ? "on" : "off");
    } catch {
      // private mode: keep it for this visit only
    }
    return () => document.documentElement.classList.remove("large-text");
  }, [on]);
  return [on, setOn];
}

function Toggle({ on, onChange, label }: { on: boolean; onChange: (on: boolean) => void; label: string }) {
  return (
    <button
      role="switch"
      aria-checked={on}
      onClick={() => onChange(!on)}
      className={`flex items-center gap-2 rounded-lg px-3 min-h-11 text-sm font-semibold border transition-colors ${
        on ? "bg-saffron-500 text-rail-900 border-saffron-500" : "border-slate-300 text-slate-600 hover:bg-slate-100"
      }`}
    >
      <span className={`inline-block h-3 w-3 rounded-full ${on ? "bg-rail-900" : "bg-slate-400"}`} />
      {label}
    </button>
  );
}

export default function KioskPage({ onExit, micRequest = 0, onTicket }: KioskPageProps = {}) {
  const k = useKiosk();
  const { state, mode, interim, micIssue } = k;
  const [helperOpen, setHelperOpen] = useState(false);
  // Browser speech recognition needs the internet: when it drops, say so and open typing straight away.
  const [online, setOnline] = useState(() => navigator.onLine);
  useEffect(() => {
    const update = () => {
      setOnline(navigator.onLine);
      if (!navigator.onLine) setHelperOpen(true);
    };
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);
  const [largeText, setLargeText] = useLargeText();
  const questionHeading = useRef<HTMLHeadingElement>(null);
  const previousOrder = useRef(state.order);
  const previousScreen = useRef(state.screen);
  const [updatedFields, setUpdatedFields] = useState<JourneyField[]>([]);
  useEffect(() => {
    const changed = state.screen !== "welcome" && previousScreen.current !== "welcome"
      ? changedJourneyFields(previousOrder.current, state.order) : [];
    previousOrder.current = state.order;
    previousScreen.current = state.screen;
    if (state.screen === "welcome" || state.screen === "payment" || state.screen === "ticket") setUpdatedFields([]);
    else if (changed.length) setUpdatedFields(changed);
  }, [state.order, state.screen]);
  useEffect(() => {
    if (!updatedFields.length) return;
    const timer = window.setTimeout(() => setUpdatedFields([]), 5000);
    return () => window.clearTimeout(timer);
  }, [updatedFields]);
  useEffect(() => {
    if (state.screen === "welcome") return;
    const frame = requestAnimationFrame(() => {
      questionHeading.current?.focus({ preventScroll: true });
      const compact = !largeText && window.matchMedia("(min-width: 700px) and (max-height: 950px)").matches;
      if (compact) window.scrollTo(0, 0);
      else questionHeading.current?.scrollIntoView({ block: "nearest" });
    });
    return () => cancelAnimationFrame(frame);
  }, [state.screen, largeText]);
  useEffect(() => {
    if (!updatedFields.length) return;
    const frame = requestAnimationFrame(() => { questionHeading.current?.focus({ preventScroll: true }); questionHeading.current?.scrollIntoView({ block: "nearest" }); });
    return () => cancelAnimationFrame(frame);
  }, [updatedFields]);
  const correctionLabels: Record<JourneyField, PhraseKey> = { to: "ui.updatedDestination", people: "ui.updatedPeople", when: "ui.updatedDate", class: "ui.updatedClass" };


  const micTapRef = useRef(k.micTap);
  micTapRef.current = k.micTap;
  useEffect(() => {
    if (micRequest > 0) micTapRef.current();
  }, [micRequest]);

  useEffect(() => {
    onTicket?.(state.screen === "ticket" ? state.ticketNo : null);
  }, [state.screen, state.ticketNo, onTicket]);

  // Open the helper input automatically when the mic can't be used.
  useEffect(() => {
    if (micIssue && micIssue !== "language-not-supported" && micIssue !== "other") setHelperOpen(true);
  }, [micIssue]);

  const heard = mode === "listening" ? interim : state.heard || interim;

  const welcome = state.screen === "welcome";
  return (
    <div lang={state.lang === "bho" ? "hi" : state.lang} className={`kiosk-app min-h-screen flex flex-col ${!largeText ? "kiosk-compact" : ""}`}>
      <header className="kiosk-header no-print">
        <div className="kiosk-header-inner">
          <div className="brand-lockup">
            <span className="brand-icon"><TrainIcon className="w-7 h-7" /></span>
            <div><div className="brand-name">Bolo Ticket <span>बोलो टिकट</span></div>
              <p>{ORIGIN.name} · {ORIGIN.code}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="demo-badge">SAMPLE</span>
            {onExit && <button onClick={onExit} className="machine-link">{t("ui.viewMachine", state.lang)}</button>}
          </div>
        </div>
      </header>
      <div className="kiosk-toolbar no-print">
        <div className="toolbar-inner">
          <LanguageBar lang={state.lang} onChange={k.setLang} />
          <div className="flex flex-wrap gap-2">
            {k.canRecognize && <Toggle on={k.autoListen} onChange={k.setAutoListen} label={state.lang === "en" ? "Hands-free" : `${t("ui.handsFree", state.lang)} · Hands-free`} />}
            <Toggle on={largeText} onChange={setLargeText} label={`A+ ${t("ui.largeText", state.lang)}`} />
          </div>
        </div>
      </div>
      <main className="kiosk-main">
        <div className="workspace-heading no-print">
          <span className="eyebrow">{t("ui.generalOnly", state.lang)}</span>
          <span className="text-sm text-slate-600">Speak. Check. Collect.</span>
        </div>
        {!welcome && <StepBar state={state} />}
        {!online && (
          <div role="alert" className="no-print rounded-xl border-2 border-amber-400 bg-amber-50 px-4 py-3 font-semibold text-amber-900">
            📶 {t("ui.offline", state.lang)}
          </div>
        )}
        <StatusBanner lang={state.lang} micIssue={micIssue} voiceAvailable={k.voiceAvailable} paused={state.paused}
          onUseHindi={() => { k.clearMicIssue(); k.setLang("hi"); }}
          onOpenHelper={() => setHelperOpen(true)} onDismissMic={() => { k.clearMicIssue(); k.micTap(); }} />
        <div className="correction-feedback no-print" role="status" aria-live="polite" aria-atomic="true">
          {updatedFields.length > 0 && <p><span aria-hidden="true">✓</span> {updatedFields.map(field => t(correctionLabels[field], state.lang)).join(" · ")}</p>}
        </div>
        <div className={`kiosk-workspace ${welcome ? "is-welcome" : state.screen === "ticket" ? "is-ticket" : ""}`}>
          <section className="interaction-panel">
            {welcome ? <WelcomeScreen lang={state.lang} /> : (
              <>
                <div className="question-card no-print pop">
                  <span className="eyebrow">{t("ui.yourJourney", state.lang)}</span>
                  <h1 ref={questionHeading} tabIndex={-1} aria-live="polite">{state.screen === "confirm" ? t("ui.reviewTitle", state.lang) : state.screen === "ticket" ? t("ui.ticketTitle", state.lang) : state.screen === "payment" ? t(state.payMethod ? "ui.demoPayment" : "ui.awaitingPayment", state.lang) : state.kioskLine}</h1>
                </div>
                {heard && (state.screen === "order" || state.screen === "confirm") && <div className={`heard-card no-print ${state.screen === "confirm" ? "heard-compact" : ""}`}>
                  <Bi k="ui.heard" lang={state.lang} />
                  <p className={mode === "listening" ? "text-slate-500" : "text-rail-900"}>“{heard}”</p>
                </div>}
                <div className="screen-content">
                  {state.screen === "order" && <><ClarifyPanel k={k} />{state.showTrains && state.order.dest && <SampleTrains k={k} />}</>}
                  {state.screen === "confirm" && <ConfirmScreen k={k} />}
                  {state.screen === "payment" && <PaymentScreen k={k} />}
                  {state.screen === "ticket" && <TicketScreen k={k} />}
                </div>
              </>
            )}
            <div className={`voice-dock no-print ${welcome ? "welcome-dock" : ""} ${helperOpen ? "helper-open" : ""}`}>
              <MicButton mode={mode} onPress={() => { k.clearMicIssue(); k.micTap(); }} lang={state.lang} compact={!welcome} issue={!!micIssue || k.autoStopped} disabled={!k.canRecognize} />
              {!k.canRecognize && <p className="text-sm text-slate-600 text-center">{t("ui.voiceUnavailable", state.lang)}</p>}
              {k.autoStopped && mode === "idle" && !welcome && <p className="text-base font-semibold text-amber-800 text-center">{t("ui.autoStopped", state.lang)}</p>}
              <HelperInput lang={state.lang} open={helperOpen} onToggle={() => setHelperOpen(o => !o)} onSubmit={text => { k.helperSubmit(text); setHelperOpen(false); }} />
              {!welcome && state.screen !== "ticket" && <button onClick={k.cancel} className="cancel-link">{t("ui.cancelRestart", state.lang)}</button>}
            </div>
          </section>
          <aside className="journey-sidebar no-print">
            {welcome ? <>
              <div className="sidebar-ticket-icon"><TrainIcon className="w-8 h-8" /></div>
              <p className="eyebrow">A LITTLE HELP, EVERY STEP</p>
              <h2>Your ticket.<br />In your language.</h2>
              <p className="sidebar-intro">No station codes to remember. Just speak as you would at the counter.</p>
              <ol className="journey-guide">
                <li><span>01</span><div><strong>Tell us where</strong><p>Say your station and passenger count.</p></div></li>
                <li><span>02</span><div><strong>Check the details</strong><p>Listen back and change anything.</p></div></li>
                <li><span>03</span><div><strong>Pay & collect</strong><p>Try simulated UPI or cash, then print.</p></div></li>
              </ol>
              <div className="sidebar-note">6 languages · Voice + touch + typing</div>
            </> : <SlotChips state={state} updatedFields={updatedFields} />}
          </aside>
        </div>
        <ConversationLog turns={k.turns} lang={state.lang} />
      </main>
      <footer className="kiosk-footer no-print">
        <span>{t("ui.demoNotice", state.lang)}</span>
        <span className="speech-engine" title="Speech-to-text engine in use">
          🎙 {k.engine === "wispr" ? "Wispr Flow speech" : "Browser speech"}
        </span>
        <nav aria-label="Booking tools"><Link to="/compare">Voice vs form</Link><Link to="/admin">Booking evidence</Link></nav>
      </footer>
    </div>
  );
}
