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
    <div className="language-bar flex flex-wrap gap-1.5" role="radiogroup" aria-label="Language">
      {LANGS.map((l) => (
        <button
          key={l.code}
          role="radio"
          aria-checked={lang === l.code}
          onClick={() => onChange(l.code)}
          className={`min-h-11 px-3 rounded-lg text-base font-semibold border transition ${
            lang === l.code ? "bg-saffron-500 border-saffron-500 text-rail-900" : "bg-white border-transparent text-slate-600 hover:bg-slate-100"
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
  issue = false,
  compact = false,
}: {
  mode: VoiceMode;
  onPress: () => void;
  lang: Lang;
  disabled?: boolean;
  issue?: boolean;
  /** Smaller, side-by-side layout once a conversation is under way, so the sticky bar doesn't hide the screen. */
  compact?: boolean;
}) {
  const listening = mode === "listening";
  const speaking = mode === "speaking";
  const processing = mode === "processing";
  return (
    <div className={`voice-control ${listening ? "voice-listening" : speaking ? "voice-speaking" : issue ? "voice-error" : "voice-ready"} flex items-center ${compact ? "flex-row gap-4" : "flex-col gap-3"}`}>
      <button
        onClick={onPress}
        disabled={disabled}
        aria-label={t(processing ? "ui.interrupt" : disabled ? "ui.typeInstead" : listening ? "ui.stopListening" : speaking ? "ui.interrupt" : issue ? "ui.retry" : "ui.tapToSpeak", lang)}
        aria-pressed={listening}
        className={`relative ${compact ? "w-16 h-16 shrink-0" : "w-24 h-24 sm:w-28 sm:h-28"} rounded-full grid place-items-center shadow-md transition focus:outline-none focus-visible:ring-8 focus-visible:ring-saffron-500/50 disabled:opacity-40 ${
          listening ? "bg-emerald-700 text-white" : speaking ? "bg-rail-800 text-white" : "bg-saffron-500 text-rail-900 hover:bg-saffron-600"
        }`}
      >
        {listening && (
          <>
            <span className="mic-ring absolute inset-0 rounded-full bg-emerald-500" />
            <span className="mic-ring delay absolute inset-0 rounded-full bg-emerald-500" />
          </>
        )}
        <span className="relative">
          {listening ? (
            <StopIcon className={compact ? "w-7 h-7" : "w-10 h-10"} />
          ) : speaking ? (
            <Wave />
          ) : (
            <MicIcon className={compact ? "w-8 h-8" : "w-12 h-12"} />
          )}
        </span>
      </button>
      <div className={`${compact ? "text-lg text-left" : "text-xl text-center"} font-bold`} aria-live="polite">
        <span className="voice-state">{t(processing ? "ui.processing" : disabled ? "ui.typeInstead" : listening ? "ui.stopListening" : speaking ? "ui.interrupt" : issue ? "ui.micError" : "ui.ready", lang)}</span>
        <Bi k={processing ? "ui.interrupt" : disabled ? "ui.typeInstead" : listening ? "ui.listening" : speaking ? "ui.speaking" : issue ? "ui.retry" : "ui.tapToSpeak"} lang={lang} className={compact ? "items-start" : "items-center"} />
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
  pressed,
  disabled,
  className = "",
}: {
  pressed?: boolean;
  disabled?: boolean;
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
    <button type="button" aria-pressed={pressed} disabled={disabled} aria-busy={disabled || undefined} onClick={onClick} className={`min-h-16 disabled:opacity-60 disabled:cursor-wait px-6 rounded-2xl text-2xl font-bold flex items-center justify-center gap-3 transition ${tones[tone]} ${className}`}>
      {children}
    </button>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 pop ${className}`}>{children}</div>;
}
