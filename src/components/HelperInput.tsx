import { useEffect, useRef, useState } from "react";
import { KeyboardIcon } from "./icons";

/** Separate text input for a station helper — used when the mic is blocked or unavailable. Feeds the same parser. */
export function HelperInput({ open, onToggle, onSubmit }: { open: boolean; onToggle: () => void; onSubmit: (text: string) => void }) {
  const [text, setText] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  return (
    <div className="no-print">
      <button onClick={onToggle} className="flex items-center gap-2 text-rail-800 font-semibold underline underline-offset-4">
        <KeyboardIcon /> {open ? "Hide station helper input" : "Station helper: type instead"}
      </button>
      {open && (
        <form
          className="mt-2 flex gap-2"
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
            placeholder='e.g. "Do log Patna, general, aaj raat"'
            aria-label="Station helper input"
            className="flex-1 min-h-14 rounded-xl border-2 border-slate-300 px-4 text-xl focus:border-rail-700 focus:outline-none"
          />
          <button type="submit" className="min-h-14 px-6 rounded-xl bg-rail-800 text-white text-xl font-bold">
            Send
          </button>
        </form>
      )}
    </div>
  );
}
