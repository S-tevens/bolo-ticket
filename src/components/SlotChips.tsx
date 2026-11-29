// "Understood so far": each detail of the request appears as a chip as soon as the parser hears it.
import { fareFor } from "../domain";
import { localName, t, type PhraseKey } from "../i18n/prompts";
import { byCode } from "../nlu/stationMatcher";
import type { JourneyField } from "../kiosk/journeyChanges";
import type { KioskState } from "../kiosk/kioskMachine";

interface Chip {
  id: JourneyField;
  label: PhraseKey;
  value?: string;
  active: boolean;
}

export function SlotChips({ state, updatedFields = [] }: { state: KioskState; updatedFields?: JourneyField[] }) {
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
    <section aria-label={t("ui.understood", "en")} className="journey-summary no-print">
      <span className="eyebrow">{t("ui.yourJourney", lang)}</span>
      <div className="summary-title">
        {t("ui.understood", lang)}
        {lang !== "en" && <span className="opacity-70"> · {t("ui.understood", "en")}</span>}
      </div>
      <div className="summary-fields">
        {chips.map((c) => (
          <div
            key={`${c.id}:${c.value ?? ""}`}
            className={`summary-field ${updatedFields.includes(c.id) ? "field-updated" : ""} pop rounded-xl border px-4 py-3 ${
              c.active
                ? "border-saffron-500 bg-amber-50 "
                : c.value
                  ? "border-emerald-500 bg-emerald-50"
                  : "border-dashed border-slate-300 bg-white"
            }`}
          >
            <div className="text-sm uppercase tracking-wide text-slate-500">{t(c.label, lang)}</div>
            <div className={`text-xl font-bold leading-snug ${c.value ? "text-slate-900" : "text-slate-400"}`}>
              {c.value ? (c.active || c.value.endsWith("?") ? c.value : `${c.value} ✓`) : "?"}
            </div>
          </div>
        ))}
      </div>
      {state.order.dest && state.order.adults !== undefined && state.order.children !== undefined && <div className="summary-fare"><span>{t("ui.fare", state.lang)}<small>{t("ui.demoPayment", lang)}</small></span><strong>₹{fareFor(state.order).total}</strong></div>}
      <p className="summary-footnote">{t("ui.from", lang)} Chennai Central · MAS<br />{t("ui.demoNotice", lang)}</p>
    </section>
  );
}
