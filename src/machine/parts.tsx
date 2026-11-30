// Hardware parts of the vending-machine cabinet, drawn with CSS + inline SVG.
import { forwardRef } from "react";
import { MicIcon } from "../components/icons";

/** A labelled module on the control strip (Hindi on top, English below). */
export function Module({ hi, en, highlight = false, children }: { hi: string; en: string; highlight?: boolean; children: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-1.5 min-w-0">
      <div className={`rounded-md px-1.5 py-0.5 text-center leading-tight ${highlight ? "bg-saffron-500" : "bg-rail-900 ring-1 ring-white/10"}`}>
        <div className={`text-[clamp(7px,1.9vw,10px)] font-bold ${highlight ? "text-rail-900" : "text-white"}`}>{hi}</div>
        <div className={`text-[clamp(6px,1.6vw,8px)] uppercase tracking-wide ${highlight ? "text-rail-900/75 font-bold" : "text-white/70"}`}>{en}</div>
      </div>
      {children}
    </div>
  );
}

/** The microphone: the one part a normal ticket machine doesn't have. Glows to invite speaking. */
export const MicModule = forwardRef<HTMLButtonElement, { onPress: () => void }>(function MicModule({ onPress }, ref) {
  return (
    <button
      ref={ref}
      onClick={onPress}
      aria-label="Microphone — tap to start speaking"
      className="mic-glow relative w-[clamp(44px,13vw,64px)] aspect-square rounded-full bg-gradient-to-b from-slate-700 to-slate-900 grid place-items-center focus:outline-none focus-visible:ring-4 focus-visible:ring-saffron-500"
    >
      <span className="mic-ring absolute inset-0 rounded-full bg-saffron-500/60" />
      <span className="relative w-[70%] aspect-square rounded-full bg-saffron-500 text-rail-900 grid place-items-center">
        <MicIcon className="w-[60%] h-[60%]" />
      </span>
    </button>
  );
});

export function SpeakerGrille() {
  return (
    <div className="w-[clamp(40px,12vw,58px)] aspect-square rounded-xl bg-slate-800 p-1.5 grid grid-cols-5 gap-1" aria-hidden>
      {Array.from({ length: 25 }).map((_, i) => (
        <span key={i} className="rounded-full bg-slate-950" />
      ))}
    </div>
  );
}

export function QrScanner() {
  return (
    <div className="w-[clamp(40px,12vw,58px)] aspect-square rounded-xl bg-slate-300 p-1.5 shadow-inner" aria-hidden>
      <div className="w-full h-full rounded-md bg-gradient-to-br from-slate-900 to-slate-700 grid place-items-center">
        <span className="w-1/2 h-0.5 bg-red-500/80 shadow-[0_0_6px_2px_rgba(239,68,68,0.6)]" />
      </div>
    </div>
  );
}

export function CashSlot() {
  return (
    <div className="w-[clamp(40px,12vw,58px)] aspect-square rounded-xl bg-slate-300 grid place-items-center shadow-inner" aria-hidden>
      <div className="w-2/3 h-2 rounded-full bg-slate-900" />
    </div>
  );
}

/** Ticket tray. When a ticket was just issued, a paper ticket slides out of it. */
export function TicketTray({ ticket }: { ticket?: string | null }) {
  return (
    <div className="relative">
      <div className="rounded-md bg-rail-900 px-2 py-0.5 text-center leading-tight mb-1.5">
        <span className="text-[clamp(7px,1.9vw,10px)] font-bold text-white">टिकट / रसीद</span>
        <span className="text-[clamp(6px,1.6vw,8px)] uppercase tracking-wide text-white/70 ml-1">Ticket / Receipt</span>
      </div>
      <div className="relative h-[clamp(22px,6vw,34px)] rounded-lg bg-slate-300 shadow-inner overflow-visible">
        <div className="absolute inset-x-2 top-1/2 -translate-y-1/2 h-2 rounded-full bg-slate-900" />
        {ticket && (
          <div className="ticket-out absolute left-1/2 top-1/2 -translate-x-1/2 w-[70%] rounded-sm bg-white border border-slate-300 shadow-md px-2 py-1 text-[clamp(6px,1.6vw,9px)] leading-tight text-slate-700">
            <div className="font-bold text-red-600">SAMPLE TICKET</div>
            <div className="font-mono">{ticket}</div>
          </div>
        )}
      </div>
    </div>
  );
}

/** Generic modern train drawing for the lower panel (original art). */
export function TrainArt() {
  return (
    <svg viewBox="0 0 320 70" className="w-full h-auto" aria-hidden>
      <path d="M0 62h320" stroke="#94a3b8" strokeWidth="2" />
      <path d="M8 50 Q10 22 52 18 H300 a12 12 0 0 1 12 12 V50 a8 8 0 0 1 -8 8 H16 a8 8 0 0 1 -8 -8z" fill="#f8fafc" stroke="#1d438f" strokeWidth="2" />
      <path d="M8 50 Q10 22 52 18 H66 L40 50z" fill="#1d438f" />
      <path d="M14 44h298" stroke="#f59e0b" strokeWidth="3" />
      {[80, 118, 156, 194, 232, 270].map((x) => (
        <rect key={x} x={x} y="26" width="26" height="12" rx="2" fill="#0b1f4b" opacity="0.85" />
      ))}
      {[40, 100, 220, 280].map((x) => (
        <circle key={x} cx={x} cy="60" r="5" fill="#334155" />
      ))}
    </svg>
  );
}
