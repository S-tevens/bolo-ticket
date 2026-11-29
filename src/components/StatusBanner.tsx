import { useState } from "react";
import type { RecognitionError } from "../speech/speechService";
import { t, type PhraseKey } from "../i18n/prompts";
import { type Lang } from "../types";

interface Props {
  lang: Lang;
  micIssue: RecognitionError | null;
  voiceAvailable: boolean;
  paused: boolean;
  onUseHindi: () => void;
  onOpenHelper: () => void;
  onDismissMic: () => void;
}

const MIC_MESSAGES: Partial<Record<RecognitionError, PhraseKey>> = {
  "not-allowed": "ui.micBlocked", unsupported: "ui.voiceUnavailable",
  network: "ui.serviceUnavailable", other: "ui.micError", "no-speech": "ui.micError",
  "language-not-supported": "ui.voiceUnavailable",
};

/** Explains every fallback in plain words and lets the passenger choose how to continue. */
export function StatusBanner({ lang, micIssue, voiceAvailable, paused, onUseHindi, onOpenHelper, onDismissMic }: Props) {
  const [voiceDismissed, setVoiceDismissed] = useState<Lang | null>(null);
  const banners: JSX.Element[] = [];
  const message = micIssue && MIC_MESSAGES[micIssue];
  if (message) banners.push(
    <Banner key="mic" tone="warn">
      <p className="font-semibold">{t(message, lang)}</p>
      <div className="flex flex-wrap gap-2 mt-2">
        <Action onClick={onOpenHelper}>{t("ui.typeInstead", lang)}</Action>
        {(micIssue === "network" || micIssue === "other" || micIssue === "no-speech" || micIssue === "not-allowed") && <Action onClick={onDismissMic}>{t("ui.retry", lang)}</Action>}
        {micIssue === "language-not-supported" && <Action onClick={onUseHindi}>{t("ui.useHindi", lang)}</Action>}
      </div>
    </Banner>
  );

  if (lang === "bho") {
    banners.push(
      <Banner key="bho" tone="info">
        भोजपुरी के लिए हिंदी आवाज़ पहचान और हिंदी आवाज़ इस्तेमाल हो रही है। · Bhojpuri uses Hindi speech recognition and a Hindi voice.
      </Banner>,
    );
  }

  if (!voiceAvailable && voiceDismissed !== lang) {
    banners.push(
      <Banner key="voice" tone="info">
        <p className="font-semibold">{t("ui.noVoice", lang)}</p>
        <div className="flex flex-wrap gap-2 mt-2">
          <Action onClick={() => setVoiceDismissed(lang)}>{t("ui.continueText", lang)}</Action>
          {lang !== "hi" && <Action onClick={onUseHindi}>{t("ui.useHindi", lang)}</Action>}
        </div>
      </Banner>,
    );
  }

  if (paused) {
    banners.push(
      <Banner key="pause" tone="info">
        {t("ui.paused", lang)}
      </Banner>,
    );
  }

  return banners.length ? <div className="flex flex-col gap-2 no-print">{banners}</div> : null;
}

function Banner({ children, tone }: { children: React.ReactNode; tone: "warn" | "info" }) {
  return (
    <div
      role="status"
      className={`rounded-2xl px-4 py-3 text-base ${tone === "warn" ? "bg-amber-50 border-2 border-amber-400 text-amber-950" : "bg-sky-50 border border-sky-300 text-sky-950"}`}
    >
      {children}
    </div>
  );
}

function Action({ children, onClick }: { children: React.ReactNode; onClick: () => void }) {
  return (
    <button onClick={onClick} className="min-h-11 rounded-xl bg-white border-2 border-current px-4 font-semibold hover:bg-white/70">
      {children}
    </button>
  );
}
