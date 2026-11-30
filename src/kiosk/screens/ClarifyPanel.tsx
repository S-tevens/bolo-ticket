import { useEffect, useState } from "react";
import { BigButton, Bi, Card } from "../../components/ui";
import { PersonIcon, PinIcon, CheckIcon } from "../../components/icons";
import { localName, t } from "../../i18n/prompts";
import { byCode } from "../../nlu/stationMatcher";
import type { Kiosk } from "../useKiosk";

/** Shown while the kiosk needs one more answer: which station, how many people, or the adult/child split. */
export function ClarifyPanel({ k }: { k: Kiosk }) {
  const { state } = k;
  if (state.pending === "which" && state.choices.length) return <StationChoices k={k} />;
  if (state.pending === "count") return <CountPad k={k} />;
  if (state.pending === "split" && state.order.total) return <SplitPicker k={k} total={state.order.total} />;
  return null;
}

function StationChoices({ k }: { k: Kiosk }) {
  const { state } = k;
  const stations = state.choices.map((c) => byCode(c)!).filter(Boolean);
  const big = stations.length <= 3;
  return (
    <section className="station-choices" aria-label={t("ui.chooseStation", state.lang)}><div className={`grid gap-4 ${big ? "grid-cols-1 sm:grid-cols-2" : "grid-cols-2 sm:grid-cols-3"}`}>
      {stations.map((s, i) => (
        <button
          key={s.code}
          onClick={() => k.chooseStation(s.code)}
          className="station-choice pop bg-white rounded-3xl shadow-md border-4 border-transparent hover:border-saffron-500 focus-visible:border-saffron-500 p-5 text-left flex gap-4 items-center min-h-28"
        >
          <span className="shrink-0 w-12 h-12 rounded-full bg-rail-800 text-white grid place-items-center text-2xl font-bold">{i + 1}</span>
          <span className="flex flex-col">
            <span className={`${big ? "text-3xl" : "text-2xl"} font-extrabold text-rail-900`}>{localName(s, state.lang)}</span>
            <span className="text-lg text-slate-600 flex items-center gap-1">
              <PinIcon className="w-5 h-5" /> {s.name} · {s.code} · {s.state}
            </span>
          </span>
        </button>
      ))}
    </div></section>
  );
}

function CountPad({ k }: { k: Kiosk }) {
  return (
    <Card>
      <div className="text-xl font-semibold mb-3 text-slate-700">
        <Bi k="askCount" lang={k.state.lang} />
      </div>
      <div className="grid grid-cols-3 gap-3">
        {[1, 2, 3, 4, 5, 6].map((n) => (
          <button
            key={n}
            onClick={() => k.setTotal(n)}
            className="min-h-24 rounded-2xl bg-rail-100 hover:bg-saffron-500 text-rail-900 flex flex-col items-center justify-center"
          >
            <span className="flex">
              {Array.from({ length: Math.min(n, 3) }).map((_, i) => (
                <PersonIcon key={i} className="w-7 h-7" />
              ))}
              {n > 3 && <span className="text-xl font-bold">+</span>}
            </span>
            <span className="text-3xl font-extrabold">{n}</span>
          </button>
        ))}
      </div>
    </Card>
  );
}

function Stepper({ label, value, onChange, max, child, lang }: { lang: import("../../types").Lang; label: React.ReactNode; value: number; onChange: (v: number) => void; max: number; child?: boolean }) {
  return (
    <div className="passenger-stepper flex items-center justify-between gap-3 py-2">
      <div className="flex items-center gap-2 text-2xl font-bold">
        <PersonIcon child={child} className="w-9 h-9" /> {label}
      </div>
      <div className="flex items-center gap-3">
        <button aria-label={t("ui.less", lang)} onClick={() => onChange(Math.max(0, value - 1))} className="w-14 h-14 rounded-full bg-rail-100 text-3xl font-bold">−</button>
        <span className="w-10 text-center text-4xl font-extrabold">{value}</span>
        <button aria-label={t("ui.more", lang)} onClick={() => onChange(Math.min(max, value + 1))} className="w-14 h-14 rounded-full bg-rail-100 text-3xl font-bold">+</button>
      </div>
    </div>
  );
}

function SplitPicker({ k, total }: { k: Kiosk; total: number }) {
  const [adults, setAdults] = useState(total);
  const [children, setChildren] = useState(0);
  useEffect(() => {
    setAdults(total);
    setChildren(0);
  }, [total]);
  return (
    <Card className="passenger-picker">
      <Stepper lang={k.state.lang} label={<Bi k="ui.adults" lang={k.state.lang} />} value={adults} onChange={setAdults} max={10} />
      <Stepper lang={k.state.lang} label={<Bi k="ui.children" lang={k.state.lang} />} value={children} onChange={setChildren} max={10} child />
      <BigButton onClick={() => k.setCounts(adults, children)} className="w-full mt-3" tone="primary">
        <CheckIcon /> <Bi k="ui.yes" lang={k.state.lang} />
      </BigButton>
    </Card>
  );
}
