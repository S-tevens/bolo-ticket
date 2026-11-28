import { t } from "../../i18n/prompts";
import { TrainIcon } from "../../components/icons";
import type { Lang } from "../../types";

const EXAMPLES = ["Do log Patna, general, aaj raat", "দুই জন হাওড়া", "ତିନି ଜଣ ଭୁବନେଶ୍ୱର", "ரெண்டு பேர் Ranchi", "Two tickets to Gorakhpur"];

export function WelcomeScreen({ lang }: { lang: Lang }) {
  return (
    <div className="flex flex-col items-center text-center gap-5 pt-4 pop">
      <div className="w-24 h-24 rounded-3xl bg-rail-800 text-white grid place-items-center shadow-lg">
        <TrainIcon className="w-14 h-14" />
      </div>
      <h1 className="text-4xl sm:text-5xl font-extrabold text-rail-900 leading-tight">{t("welcome", lang)}</h1>
      {lang !== "en" && <p className="text-xl text-slate-600">{t("welcome", "en")}</p>}
      <p className="text-lg text-slate-600 max-w-md">
        Tap the big button and speak, like you would at the counter. No station codes, no typing.
      </p>
      <ul className="flex flex-wrap justify-center gap-2 max-w-xl" aria-label="Things you can say">
        {EXAMPLES.map((ex) => (
          <li key={ex} className="rounded-full bg-white border border-slate-300 px-4 py-2 text-lg text-slate-700">
            “{ex}”
          </li>
        ))}
      </ul>
    </div>
  );
}
