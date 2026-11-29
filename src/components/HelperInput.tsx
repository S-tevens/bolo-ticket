import { useEffect, useRef, useState } from "react";
import { t } from "../i18n/prompts";
import type { Lang } from "../types";
import { KeyboardIcon } from "./icons";

/** Separate text input for a station helper — used when the mic is blocked or unavailable. Feeds the same parser. */
export function HelperInput({ open, onToggle, onSubmit, lang = "en" }: { lang?: Lang; open: boolean; onToggle: () => void; onSubmit: (text: string) => void }) {
  const [text, setText] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  return (
    <div className="helper-input no-print">
      <button onClick={onToggle} aria-expanded={open} aria-controls="helper-form" className="helper-toggle">
        <KeyboardIcon /> {t(open ? "ui.hideInput" : "ui.typeInstead", lang)}
      </button>
      {open && (
        <form
          id="helper-form" className="mt-3 flex gap-2 w-full"
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit(text);
            setText("");
          }}
        >
          <input
            ref={inputRef}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={t("ui.inputExample", lang)}
            aria-label={t("ui.typeInstead", lang)}
            className="flex-1 min-w-0 min-h-14 rounded-xl border-2 border-slate-300 px-4 text-base focus:border-rail-700 focus:outline-none"
          />
          <button type="submit" disabled={!text.trim()} className="min-h-14 px-4 disabled:opacity-40 rounded-xl bg-rail-800 text-white text-xl font-bold">
            {t("ui.send", lang)}
          </button>
        </form>
      )}
    </div>
  );
}
