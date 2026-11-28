// The last few turns as chat bubbles, so a bystander (or a video viewer) can follow the exchange.
// Lives in memory only and is cleared with the session; nothing is stored or sent.
import { t } from "../i18n/prompts";
import type { Turn } from "../kiosk/useKiosk";
import type { Lang } from "../types";

export function ConversationLog({ turns, lang }: { turns: Turn[]; lang: Lang }) {
  if (turns.length < 2) return null;
  return (
    <details open className="no-print rounded-2xl border border-slate-200 bg-white/70 px-4 py-3 group">
      <summary className="cursor-pointer select-none text-sm font-semibold text-slate-600">
        💬 {t("ui.conversation", lang)}
        {lang !== "en" && <span className="font-normal opacity-70"> · Conversation</span>}
      </summary>
      <ul className="mt-3 flex flex-col gap-2 max-h-72 overflow-y-auto">
        {turns.map((turn) => (
          <li key={turn.id} className={`pop flex ${turn.who === "passenger" ? "justify-end" : "justify-start"}`}>
            <div
              className={`max-w-[85%] rounded-2xl px-3 py-2 text-base leading-snug ${
                turn.who === "passenger" ? "bg-saffron-500 text-rail-900 rounded-br-sm" : "bg-rail-800 text-white rounded-bl-sm"
              }`}
            >
              <div className="text-[0.7rem] uppercase tracking-wide opacity-70">
                {turn.who === "passenger" ? `${t("ui.you", lang)}${turn.viaHelper ? " · ⌨ helper" : " · 🎤"}` : "Bolo Ticket"}
              </div>
              {turn.text}
            </div>
          </li>
        ))}
      </ul>
    </details>
  );
}
