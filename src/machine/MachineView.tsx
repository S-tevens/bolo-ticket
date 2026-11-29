import { forwardRef, useEffect, useState } from "react";
import { t } from "../i18n/prompts";
import type { Lang } from "../types";
import { CashSlot, MicModule, Module, QrScanner, SpeakerGrille, TicketTray, TrainArt } from "./parts";

const STEPS: [string, string][] = [
  ["अपनी मंज़िल बोलिए", "Speak your destination"],
  ["सुनकर जाँच कीजिए", "Check the read-back"],
  ["UPI या नकद दीजिए", "Pay by UPI or cash"],
  ["टिकट ले लीजिए", "Take your ticket"],
];

interface Props {
  onOpenScreen: () => void;
  onMic: () => void;
  ticket?: string | null;
  /** The passenger has been idle on the platform: invite them to tap the screen. */
  hint?: boolean;
}

/**
 * A station ticket vending machine, drawn in CSS. Its screen is a button: tapping it zooms into the kiosk.
 * Original Bolo Ticket branding — no railway logos or marks.
 */
export const MachineView = forwardRef<HTMLButtonElement, Props>(function MachineView({ onOpenScreen, onMic, ticket, hint = false }, screenRef) {
  return (
    <div className="relative w-[min(92vw,520px)] mx-auto select-none">
      {/* Top lip with a light strip */}
      <div className="mx-[3%] h-[clamp(8px,2vw,12px)] rounded-t-[22px] bg-gradient-to-b from-rail-800 to-rail-900" />
      <div className="mx-[5%] h-1 rounded-b bg-saffron-500 shadow-[0_0_12px_2px_rgba(245,158,11,0.6)]" />
      {/* Cabinet */}
      <div className="brushed-metal rounded-t-[22px] rounded-b-xl p-[clamp(8px,2.4vw,14px)] border border-slate-300 -mt-1">
        {/* Header sign */}
        <div className="rounded-2xl bg-rail-900 text-white px-4 py-[clamp(6px,2vw,12px)] flex items-center justify-between gap-2 border-b-[3px] border-saffron-500 shadow-[0_6px_18px_-6px_rgba(245,158,11,0.55)]">
          <div className="leading-tight">
            <div className="text-[clamp(14px,4.4vw,24px)] font-extrabold">बोलो टिकट मशीन</div>
            <div className="text-[clamp(9px,2.5vw,13px)] font-bold tracking-[0.18em] text-saffron-500">VOICE TICKET MACHINE</div>
          </div>
          <div className="text-right leading-tight">
            <div className="text-[clamp(8px,2.2vw,11px)] text-white/80">Chennai Central</div>
            <div className="text-[clamp(8px,2.2vw,11px)] flex items-center gap-1 justify-end">
              <span className="led-pulse w-2 h-2 rounded-full bg-emerald-400" /> DEMO
            </div>
          </div>
        </div>

        {/* Camera dot */}
        <div className="flex justify-center py-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-slate-800 ring-2 ring-slate-400" />
        </div>

        {/* Screen + instructions */}
        <div className="grid grid-cols-[1fr_32%] gap-[clamp(6px,2vw,12px)] items-stretch">
          <div className="screen-bezel relative rounded-2xl p-[clamp(6px,1.8vw,10px)] pb-[clamp(4px,1.2vw,7px)]">
            <button
              ref={screenRef}
              onClick={onOpenScreen}
              aria-label="Tap the screen to start Bolo Ticket"
              className={`mini-screen ${hint ? "screen-call" : ""} group relative w-full aspect-[4/3] rounded-lg overflow-hidden bg-slate-100 text-left focus:outline-none focus-visible:ring-4 focus-visible:ring-saffron-500`}
              style={{ containerType: "inline-size" }}
            >
              <MiniWelcome />
              <span className="screen-glare pointer-events-none absolute inset-0" />
            </button>
            {hint && <TapHint />}
            <div className="flex items-center justify-center gap-1.5 pt-[clamp(3px,1vw,6px)] text-[clamp(6px,1.6vw,8px)] font-semibold tracking-[0.2em] text-slate-400" aria-hidden>
              <span className="led-pulse w-1.5 h-1.5 rounded-full bg-emerald-400" /> TOUCH · स्पर्श
            </div>
          </div>
          <div className="rounded-2xl bg-white border border-slate-300 shadow-[inset_0_1px_3px_rgba(15,23,42,0.12)] p-[clamp(6px,1.8vw,10px)] flex flex-col">
            <div className="text-[clamp(8px,2.2vw,11px)] font-bold text-rail-900 border-b border-slate-200 pb-1 mb-1">
              निर्देश · Instructions
            </div>
            <ol className="flex-1 flex flex-col justify-around gap-1">
              {STEPS.map(([hi, en], i) => (
                <li key={en} className="flex gap-1.5 items-start leading-tight">
                  <span className="shrink-0 w-[clamp(13px,3.6vw,18px)] aspect-square rounded-full bg-rail-800 text-white grid place-items-center text-[clamp(7px,2vw,10px)] font-bold">
                    {i + 1}
                  </span>
                  <span>
                    <span className="block text-[clamp(7px,2vw,10px)] font-semibold text-slate-800">{hi}</span>
                    <span className="block text-[clamp(6px,1.7vw,9px)] text-slate-500">{en}</span>
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </div>

        {/* Control strip */}
        <div className="mt-[clamp(8px,2.4vw,14px)] rounded-2xl bg-gradient-to-b from-rail-800 to-rail-900 p-[clamp(8px,2.4vw,14px)] grid grid-cols-4 gap-2 items-end shadow-[inset_0_2px_6px_rgba(0,0,0,0.45)]">
          <Module hi="बोलिए" en="Speak" highlight>
            <MicModule onPress={onMic} />
          </Module>
          <Module hi="स्पीकर" en="Speaker">
            <SpeakerGrille />
          </Module>
          <Module hi="QR स्कैनर" en="QR scanner">
            <QrScanner />
          </Module>
          <Module hi="नकद" en="Cash">
            <CashSlot />
          </Module>
        </div>

        {/* Lower panel */}
        <div className="mt-[clamp(8px,2.4vw,14px)] rounded-2xl bg-gradient-to-b from-sky-100 to-white border border-slate-300 p-[clamp(8px,2.4vw,14px)] flex flex-col gap-3">
          <div className="grid grid-cols-[1fr_38%] gap-3 items-end">
            <TicketTray ticket={ticket} />
            <div>
              <div className="rounded-md bg-rail-900 px-2 py-0.5 text-center leading-tight mb-1.5">
                <span className="text-[clamp(7px,1.9vw,10px)] font-bold text-white">वापसी</span>
                <span className="text-[clamp(6px,1.6vw,8px)] uppercase tracking-wide text-white/70 ml-1">Change</span>
              </div>
              <div className="h-[clamp(22px,6vw,34px)] rounded-lg bg-slate-300 shadow-inner grid place-items-center">
                <div className="w-1/2 h-2 rounded-full bg-slate-900" />
              </div>
            </div>
          </div>
          <TrainArt />
        </div>

        {/* Kick plate with vents */}
        <div className="mt-[clamp(8px,2.4vw,14px)] rounded-xl bg-gradient-to-b from-slate-700 to-slate-800 px-[8%] py-[clamp(6px,1.8vw,10px)] grid grid-cols-6 gap-[clamp(4px,1.4vw,8px)]" aria-hidden>
          {Array.from({ length: 12 }).map((_, i) => (
            <span key={i} className="h-[clamp(3px,0.9vw,5px)] rounded-full bg-slate-950 shadow-[0_1px_0_rgba(255,255,255,0.12)]" />
          ))}
        </div>
      </div>
      {/* Plinth and floor shadow */}
      <div className="mx-[6%] h-[clamp(10px,3vw,18px)] rounded-b-lg bg-gradient-to-b from-slate-500 to-slate-600" />
      <div className="floor-shadow pointer-events-none absolute left-[2%] right-[2%] -bottom-3 h-6" aria-hidden />
    </div>
  );
});

/** A live-looking miniature of the kiosk's welcome screen, sized with container units so it scales with the machine. */
// Attract mode: the greeting cycles through the kiosk's languages, like a real idle screen.
const ATTRACT: { lang: Lang; pill: string }[] = [
  { lang: "hi", pill: "हिंदी" },
  { lang: "bho", pill: "भोजपुरी" },
  { lang: "bn", pill: "বাংলা" },
  { lang: "or", pill: "ଓଡ଼ିଆ" },
  { lang: "ta", pill: "தமிழ்" },
  { lang: "en", pill: "English" },
];

function useAttractIndex(): number {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => setI((n) => (n + 1) % ATTRACT.length), 2200);
    return () => window.clearInterval(id);
  }, []);
  return i;
}

function MiniWelcome() {
  const active = useAttractIndex();
  const lang = ATTRACT[active].lang;
  return (
    <div className="absolute inset-0 flex flex-col">
      <div className="bg-rail-900 text-white flex items-center justify-between" style={{ padding: "2.5cqw 4cqw" }}>
        <span className="font-extrabold" style={{ fontSize: "4.6cqw" }}>
          Bolo Ticket <span className="text-saffron-500">· बोलो टिकट</span>
        </span>
        <span className="rounded bg-red-600 font-bold" style={{ fontSize: "2.6cqw", padding: "0.4cqw 1.4cqw" }}>
          DEMO
        </span>
      </div>
      <div className="bg-rail-900 flex justify-center flex-wrap" style={{ gap: "1.2cqw", padding: "0 4cqw 2.4cqw" }}>
        {ATTRACT.map(({ pill: l }, i) => (
          <span
            key={l}
            className={`rounded-full font-semibold transition-colors duration-300 ${i === active ? "bg-saffron-500 text-rail-900" : "border border-white/40 text-white"}`}
            style={{ fontSize: "2.4cqw", padding: "0.6cqw 2cqw" }}
          >
            {l}
          </span>
        ))}
      </div>
      <div className="flex-1 flex flex-col items-center justify-center text-center" style={{ gap: "2.4cqw", padding: "3cqw" }}>
        <div key={lang} className="zoom-fade-in font-extrabold text-rail-900 leading-tight" style={{ fontSize: "6.4cqw", minHeight: "16cqw" }}>
          {t("welcome", lang)}
        </div>
        <div className="text-slate-500" style={{ fontSize: "3cqw" }}>
          Namaste! Tell me, where do you want to go?
        </div>
        <div className="rounded-full bg-saffron-500 grid place-items-center shadow-lg" style={{ width: "15cqw", height: "15cqw" }}>
          <svg viewBox="0 0 24 24" style={{ width: "8cqw", height: "8cqw" }} className="fill-none stroke-rail-900" strokeWidth={2} strokeLinecap="round">
            <rect x="9" y="3" width="6" height="11" rx="3" />
            <path d="M5 11a7 7 0 0 0 14 0M12 18v3M8 21h8" />
          </svg>
        </div>
        <div className="tap-hint font-bold text-rail-800" style={{ fontSize: "3.4cqw" }}>
          👆 स्क्रीन छुएँ · Tap the screen to start
        </div>
      </div>
    </div>
  );
}

/** Shown after the platform has been idle for a while: a bouncing hand and a callout over the screen. */
function TapHint() {
  return (
    <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center gap-[clamp(4px,1.2vw,8px)]">
      <span role="status" className="sr-only">
        Tap the screen to start
      </span>
      <div className="tap-callout pop rounded-xl bg-saffron-500 text-rail-900 text-center leading-tight shadow-[0_8px_24px_rgba(11,31,75,0.45)] px-[clamp(8px,2.4vw,14px)] py-[clamp(4px,1.2vw,8px)] border-2 border-white">
        <div className="text-[clamp(11px,3.2vw,17px)] font-extrabold">स्क्रीन छुएँ</div>
        <div className="text-[clamp(9px,2.4vw,13px)] font-bold">Tap the screen to start</div>
      </div>
      <span className="tap-hand text-[clamp(26px,8vw,44px)] drop-shadow-[0_4px_6px_rgba(0,0,0,0.35)]" aria-hidden>
        👆
      </span>
    </div>
  );
}
