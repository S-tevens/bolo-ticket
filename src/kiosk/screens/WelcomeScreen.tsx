import { t } from "../../i18n/prompts";
import { TrainIcon } from "../../components/icons";
import type { Lang } from "../../types";

const EXAMPLES: Record<Lang, string> = {
  hi: "दो बड़े पटना, जनरल, आज रात",
  bho: "दू लोग पटना, जनरल, आज रात",
  bn: "দুই জন হাওড়া",
  or: "ତିନି ଜଣ ଭୁବନେଶ୍ୱର",
  ta: "ரெண்டு பேர் ராஞ்சி",
  en: "Two adults to Patna, general, tonight",
};

export function WelcomeScreen({ lang }: { lang: Lang }) {
  return (
    <div className="welcome-copy pop">
      <span className="welcome-symbol"><TrainIcon className="w-7 h-7" /></span>

      <h1>{t("welcome", lang)}</h1>
      {lang !== "en" && <p className="welcome-translation">{t("welcome", "en")}</p>}
      <p className="welcome-instruction">{t("ui.welcomeInstruction", lang)}</p>
      <div className="speech-example">
        <span className="eyebrow">{t("ui.exampleLabel", lang)}</span>
        <p lang={lang === "bho" ? "hi" : lang}>“{EXAMPLES[lang]}”</p>
      </div>
    </div>
  );
}
