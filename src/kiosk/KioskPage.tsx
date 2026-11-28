import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ConversationLog } from "../components/ConversationLog";
import { HelperInput } from "../components/HelperInput";
import { SlotChips } from "../components/SlotChips";
import { StepBar } from "../components/StepBar";
import { StatusBanner } from "../components/StatusBanner";
import { Bi, LanguageBar, MicButton } from "../components/ui";
import { ORIGIN } from "../nlu/stationMatcher";
import { t } from "../i18n/prompts";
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
      className={`flex items-center gap-2 rounded-full px-3 py-1 text-sm font-semibold border transition-colors ${
        on ? "bg-saffron-500 text-rail-900 border-saffron-500" : "border-white/40 text-white/80 hover:bg-white/10"
      }`}
    >
      <span className={`inline-block h-3 w-3 rounded-full ${on ? "bg-rail-900" : "bg-white/50"}`} />
      {label}
    </button>
  );
}

export default function KioskPage({ onExit, micRequest = 0, onTicket }: KioskPageProps = {}) {
  const k = useKiosk();
  const { state, mode, interim, micIssue } = k;
  const [helperOpen, setHelperOpen] = useState(false);
  const [largeText, setLargeText] = useLargeText();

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

  return (
    <div className="min-h-screen flex flex-col">
      <header className="bg-rail-900 text-white px-4 pt-4 pb-5 no-print">
        <div className="max-w-3xl mx-auto flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-3xl font-extrabold tracking-tight">
                Bolo Ticket <span className="text-saffron-500">· बोलो टिकट</span>
              </div>
              <div className="text-white/80 text-base">
                {ORIGIN.name} ({ORIGIN.code}) · Unreserved General tickets
              </div>
            </div>
            <div className="shrink-0 flex flex-col items-end gap-2">
              <span className="rounded-lg bg-red-600 px-3 py-1 text-sm font-bold tracking-wide">DEMO</span>
              {onExit && (
                <button onClick={onExit} className="rounded-lg border border-white/40 px-3 py-1 text-sm font-semibold hover:bg-white/10">
                  ⤢ View machine
                </button>
              )}
            </div>
          </div>
          <LanguageBar lang={state.lang} onChange={k.setLang} />
          <div className="flex flex-wrap justify-center gap-2">
            {k.canRecognize && (
              <Toggle
                on={k.autoListen}
                onChange={k.setAutoListen}
                label={`🎧 ${t("ui.handsFree", state.lang)}${state.lang === "en" ? "" : " · Hands-free"}`}
              />
            )}
            <Toggle on={largeText} onChange={setLargeText} label={`A+ ${t("ui.largeText", state.lang)}${state.lang === "en" ? "" : " · Large text"}`} />
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-3xl mx-auto px-4 py-5 flex flex-col gap-4">
        <StepBar state={state} />

        <StatusBanner
          lang={state.lang}
          micIssue={micIssue}
          voiceAvailable={k.voiceAvailable}
          paused={state.paused}
          onUseHindi={() => {
            k.clearMicIssue();
            k.setLang("hi");
          }}
          onOpenHelper={() => setHelperOpen(true)}
          onDismissMic={k.clearMicIssue}
        />

        {state.screen === "welcome" ? (
          <WelcomeScreen lang={state.lang} />
        ) : (
          <>
            <div className="no-print pop rounded-3xl shadow-md p-5 sm:p-6 bg-rail-800 text-white">
              <div className="text-sm uppercase tracking-wide text-white/60 mb-1">Bolo Ticket</div>
              <p className="text-2xl sm:text-3xl font-bold leading-snug" aria-live="polite">
                {state.kioskLine}
              </p>
            </div>

            {(state.screen === "order" || state.screen === "confirm") && <SlotChips state={state} />}

            {heard && (
              <div className="no-print rounded-2xl border-2 border-slate-300 bg-white px-5 py-3">
                <div className="text-sm text-slate-500">
                  <Bi k="ui.heard" lang={state.lang} />
                </div>
                <p className={`text-3xl font-semibold ${mode === "listening" ? "text-slate-400 italic" : "text-slate-900"}`}>“{heard}”</p>
              </div>
            )}

            {state.screen === "order" && (
              <>
                <ClarifyPanel k={k} />
                {state.showTrains && state.order.dest && <SampleTrains k={k} />}
              </>
            )}
            {state.screen === "confirm" && <ConfirmScreen k={k} />}
            {state.screen === "payment" && <PaymentScreen k={k} />}
            {state.screen === "ticket" && <TicketScreen k={k} />}
          </>
        )}

        <div
          className={`${state.screen === "welcome" ? "" : "sticky bottom-0 bg-slate-100/95 backdrop-blur border-t border-slate-200"} -mx-4 px-4 ${state.screen === "welcome" ? "pt-4 pb-5" : "py-3"} flex flex-col items-center gap-2 no-print`}
        >
          <MicButton
            mode={mode}
            onPress={k.micTap}
            lang={state.lang}
            compact={state.screen !== "welcome"}
            disabled={!k.canRecognize && state.screen !== "welcome"}
          />
          {k.autoStopped && mode === "idle" && state.screen !== "welcome" && (
            <p className="text-base font-semibold text-amber-800 text-center">{t("ui.autoStopped", state.lang)}</p>
          )}
          {state.screen !== "welcome" && (
            <button onClick={k.cancel} className="text-lg font-semibold text-red-700 underline underline-offset-4">
              {state.lang === "en" ? "Cancel / start again" : `${t("ui.cancel", state.lang)} · Cancel / start again`}
            </button>
          )}
        </div>

        <ConversationLog turns={k.turns} lang={state.lang} />

        <HelperInput open={helperOpen} onToggle={() => setHelperOpen((o) => !o)} onSubmit={k.helperSubmit} />
      </main>

      <footer className="no-print text-center text-sm text-slate-500 pb-4 flex justify-center gap-4">
        <span>Demo data only — not valid for travel</span>
        <Link to="/compare" className="underline">Voice vs form</Link>
        <Link to="/admin" className="underline">Admin</Link>
      </footer>
    </div>
  );
}
