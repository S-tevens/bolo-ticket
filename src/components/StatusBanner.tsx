import { useState } from "react";
import type { RecognitionError } from "../speech/speechService";
import { LANGS, type Lang } from "../types";

interface Props {
  lang: Lang;
  micIssue: RecognitionError | null;
  voiceAvailable: boolean;
  paused: boolean;
  onUseHindi: () => void;
  onOpenHelper: () => void;
  onDismissMic: () => void;
}

const MIC_MESSAGES: Partial<Record<RecognitionError, { hi: string; en: string }>> = {
  "not-allowed": {
    hi: "माइक बंद है। स्टेशन सहायक नीचे यात्री की बात टाइप कर सकते हैं।",
    en: "Microphone access is blocked. A station helper can type the passenger's request below, or allow the mic in the browser.",
  },
  unsupported: {
    hi: "इस ब्राउज़र में आवाज़ पहचान नहीं है। स्टेशन सहायक नीचे टाइप कर सकते हैं।",
    en: "This browser has no speech recognition (use Chrome or Edge). A station helper can type below.",
  },
  network: {
    hi: "आवाज़ सेवा से जुड़ नहीं पा रहे। स्टेशन सहायक नीचे टाइप कर सकते हैं।",
    en: "The speech service can't be reached (offline?). A station helper can type below.",
  },
  other: {
    hi: "माइक में दिक्कत है। फिर से दबाइए या सहायक से टाइप करवाइए।",
    en: "Something went wrong with the microphone. Try again, or a station helper can type below.",
  },
};

/** Explains every fallback in plain words and lets the passenger choose how to continue. */
export function StatusBanner({ lang, micIssue, voiceAvailable, paused, onUseHindi, onOpenHelper, onDismissMic }: Props) {
  const [voiceDismissed, setVoiceDismissed] = useState<Lang | null>(null);
  const langName = LANGS.find((l) => l.code === lang)!;
  const banners: JSX.Element[] = [];

  if (micIssue === "language-not-supported") {
    banners.push(
      <Banner key="lang" tone="warn">
        <p className="font-semibold">{langName.native}: speech recognition isn't available in this browser.</p>
        <p className="text-sm">The kiosk can still reply in {langName.english} on screen. How would you like to continue?</p>
        <div className="flex flex-wrap gap-2 mt-2">
          <Action onClick={onUseHindi}>Speak in हिंदी (Hindi)</Action>
          <Action onClick={onOpenHelper}>Station helper types instead</Action>
        </div>
      </Banner>,
    );
  } else if (micIssue && MIC_MESSAGES[micIssue]) {
    const m = MIC_MESSAGES[micIssue]!;
    banners.push(
      <Banner key="mic" tone="warn">
        <p className="font-semibold">{m.hi}</p>
        <p className="text-sm">{m.en}</p>
        <div className="flex flex-wrap gap-2 mt-2">
          <Action onClick={onOpenHelper}>Open helper input</Action>
          {micIssue === "other" && <Action onClick={onDismissMic}>Try the mic again</Action>}
        </div>
      </Banner>,
    );
  }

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
        <p className="font-semibold">No {langName.english} voice is installed in this browser — replies are shown on screen instead.</p>
        <div className="flex flex-wrap gap-2 mt-2">
          <Action onClick={() => setVoiceDismissed(lang)}>Continue with on-screen text</Action>
          {lang !== "hi" && <Action onClick={onUseHindi}>Switch to हिंदी voice</Action>}
        </div>
      </Banner>,
    );
  }

  if (paused) {
    banners.push(
      <Banner key="pause" tone="info">
        ⏸ Paused — press the mic to continue · रुका हुआ — आगे बढ़ने के लिए माइक दबाइए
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
