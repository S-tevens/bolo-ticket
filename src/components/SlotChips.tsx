// "Understood so far": each detail of the request appears as a chip as soon as the parser hears it.
import { localName, t, type PhraseKey } from "../i18n/prompts";
import { byCode } from "../nlu/stationMatcher";
import type { KioskState } from "../kiosk/kioskMachine";

interface Chip {
  id: string;
  label: PhraseKey;
  value?: string;
  active: boolean;
}

export function SlotChips({ state }: { state: KioskState }) {
  const { order, lang, pending, choices } = state;
  const dest = order.dest
    ? localName(order.dest, lang)
    : choices.length === 2
      ? choices.map((c) => localName(byCode(c)!, lang)).join(" / ") + " ?"
      : undefined;
  const people =
    order.adults !== undefined && order.children !== undefined
      ? `${order.adults} ${t("ui.adults", lang)}${order.children ? ` + ${order.children} ${t("ui.children", lang)}` : ""}`
      : order.total !== undefined
        ? `${order.total} ${t("ui.people", lang)}`
        : undefined;
  const chips: Chip[] = [
    { id: "to", label: "ui.to", value: dest, active: pending === "destination" || pending === "which" },
    { id: "people", label: "ui.people", value: people, active: pending === "count" || pending === "split" },
    { id: "class", label: "ui.class", value: t(order.cls === "GEN" ? "classGEN" : "classSL", lang), active: false },
    { id: "when", label: "ui.when", value: t(order.timePref === "tonight" ? "tonight" : order.day, lang), active: false },
  ];

  return (
    <section aria-label={t("ui.understood", "en")} className="no-print">
      <div className="text-sm text-slate-500 mb-1.5">
        {t("ui.understood", lang)}
        {lang !== "en" && <span className="opacity-70"> · {t("ui.understood", "en")}</span>}
      </div>
      <div className="flex flex-wrap gap-2">
        {chips.map((c) => (
          <div
            key={`${c.id}:${c.value ?? ""}`}
            className={`pop rounded-2xl border-2 px-3 py-1.5 min-w-[7rem] ${
              c.active
                ? "border-saffron-500 bg-amber-50 ring-4 ring-amber-200/60"
                : c.value
                  ? "border-emerald-500 bg-emerald-50"
                  : "border-dashed border-slate-300 bg-white"
            }`}
          >
            <div className="text-xs uppercase tracking-wide text-slate-500">{t(c.label, lang)}</div>
            <div className={`text-lg font-bold leading-tight ${c.value ? "text-slate-900" : "text-slate-400"}`}>
              {c.value ? (c.active || c.value.endsWith("?") ? c.value : `${c.value} ✓`) : "?"}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
