import type { ReactNode } from "react";
import { t, type PhraseKey } from "../i18n/prompts";
import { LANGS, type Lang } from "../types";
import type { VoiceMode } from "../kiosk/useKiosk";
import { MicIcon, StopIcon } from "./icons";

/** A label in the passenger's language, with a small English line underneath for helpers and judges. */
export function Bi({ k, lang, className = "" }: { k: PhraseKey; lang: Lang; className?: string }) {
  return (
    <span className={`flex flex-col leading-tight ${className}`}>
      <span>{t(k, lang)}</span>
      {lang !== "en" && <span className="text-[0.6em] font-normal opacity-70">{t(k, "en")}</span>}
    </span>
  );
}

export function LanguageBar({ lang, onChange }: { lang: Lang; onChange: (l: Lang) => void }) {
  return (
    <div className="flex flex-wrap gap-2 justify-center" role="radiogroup" aria-label="Language">
      {LANGS.map((l) => (
        <button
          key={l.code}
          role="radio"
          aria-checked={lang === l.code}
          onClick={() => onChange(l.code)}
          className={`min-h-12 px-4 rounded-full text-lg font-semibold border-2 transition ${
            lang === l.code ? "bg-saffron-500 border-saffron-500 text-rail-900" : "bg-white/10 border-white/40 text-white hover:bg-white/20"
          }`}
          title={l.english}
        >
          {l.native}
        </button>
      ))}
    </div>
  );
}

export function MicButton({
  mode,
  onPress,
  lang,
  disabled,
  compact = false,
}: {
  mode: VoiceMode;
  onPress: () => void;
  lang: Lang;
  disabled?: boolean;
  /** Smaller, side-by-side layout once a conversation is under way, so the sticky bar doesn't hide the screen. */
  compact?: boolean;
}) {
  const listening = mode === "listening";
  const speaking = mode === "speaking";
  return (
    <div className={`flex items-center ${compact ? "flex-row gap-4" : "flex-col gap-3"}`}>
      <button
        onClick={onPress}
        disabled={disabled}
        aria-label={listening ? "Stop listening" : "Tap and speak"}
        className={`relative ${compact ? "w-24 h-24 shrink-0" : "w-36 h-36 sm:w-44 sm:h-44"} rounded-full grid place-items-center shadow-xl transition focus:outline-none focus-visible:ring-8 focus-visible:ring-saffron-500/50 disabled:opacity-40 ${
          listening ? "bg-red-600 text-white" : speaking ? "bg-rail-800 text-white" : "bg-saffron-500 text-rail-900 hover:bg-saffron-600"
        }`}
      >
        {listening && (
          <>
            <span className="mic-ring absolute inset-0 rounded-full bg-red-500" />
            <span className="mic-ring delay absolute inset-0 rounded-full bg-red-500" />
          </>
        )}
        <span className="relative">
          {listening ? (
            <StopIcon className={compact ? "w-10 h-10" : "w-14 h-14"} />
          ) : speaking ? (
            <Wave />
          ) : (
            <MicIcon className={compact ? "w-12 h-12" : "w-16 h-16 sm:w-20 sm:h-20"} />
          )}
        </span>
      </button>
      <div className={`${compact ? "text-xl text-left" : "text-2xl text-center"} font-bold`} aria-live="polite">
        <Bi k={listening ? "ui.listening" : speaking ? "ui.speaking" : "ui.tapToSpeak"} lang={lang} className={compact ? "items-start" : "items-center"} />
      </div>
    </div>
  );
}

function Wave() {
  return (
    <span className="wave flex items-center gap-1.5 h-14" aria-hidden>
      {[0, 1, 2, 3, 4].map((i) => (
        <span key={i} className="block w-2.5 h-12 rounded-full bg-white" />
      ))}
    </span>
  );
}

export function BigButton({
  children,
  onClick,
  tone = "primary",
  className = "",
}: {
  children: ReactNode;
  onClick: () => void;
  tone?: "primary" | "secondary" | "danger" | "ghost";
  className?: string;
}) {
  const tones = {
    primary: "bg-rail-800 text-white hover:bg-rail-700",
    secondary: "bg-white text-rail-900 border-2 border-rail-800 hover:bg-rail-100",
    danger: "bg-white text-red-700 border-2 border-red-600 hover:bg-red-50",
    ghost: "bg-transparent text-rail-800 underline",
  };
  return (
    <button onClick={onClick} className={`min-h-16 px-6 rounded-2xl text-2xl font-bold flex items-center justify-center gap-3 transition ${tones[tone]} ${className}`}>
      {children}
    </button>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`bg-white rounded-3xl shadow-md p-5 sm:p-6 pop ${className}`}>{children}</div>;
}
