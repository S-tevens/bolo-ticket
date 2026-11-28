// Where the passenger is in the five steps, in their language.
import { t, type PhraseKey } from "../i18n/prompts";
import type { KioskState } from "../kiosk/kioskMachine";

const STEPS: PhraseKey[] = ["ui.stepDest", "ui.stepPeople", "ui.stepCheck", "ui.stepPay", "ui.stepTicket"];

export function stepIndex(s: KioskState): number {
  switch (s.screen) {
    case "welcome":
      return -1;
    case "order":
      return s.order.dest ? 1 : 0;
    case "confirm":
      return 2;
    case "payment":
      return 3;
    case "ticket":
      return 4;
  }
}

export function StepBar({ state }: { state: KioskState }) {
  const current = stepIndex(state);
  if (current < 0) return null;
  return (
    <ol className="no-print grid grid-cols-5 gap-1.5" aria-label="Progress">
      {STEPS.map((k, i) => {
        const done = i < current;
        const now = i === current;
        return (
          <li key={k} className="flex flex-col items-center gap-1 text-center" aria-current={now ? "step" : undefined}>
            <span
              className={`h-2 w-full rounded-full transition-colors duration-500 ${done ? "bg-emerald-500" : now ? "bg-saffron-500" : "bg-slate-300"}`}
            />
            <span className={`text-xs sm:text-sm leading-tight ${now ? "font-bold text-slate-900" : done ? "text-emerald-700" : "text-slate-400"}`}>
              {done ? "✓ " : ""}
              {t(k, state.lang)}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
