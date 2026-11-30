import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { fmtSeconds, metrics, timeToConfirm, timeToTicket, useSessions } from "../metrics/metricsStore";
import { LANGS } from "../types";

const median = (xs: number[]) => {
  if (!xs.length) return undefined;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

/** A plain CSS bar chart: one labelled row per item, bar length relative to the largest value. */
function Bars({ rows, format = String }: { rows: { label: string; value: number; tone?: string }[]; format?: (v: number) => string }) {
  const max = Math.max(...rows.map((r) => r.value), 1);
  return (
    <ul className="flex flex-col gap-2">
      {rows.map((r) => (
        <li key={r.label} className="grid grid-cols-[7.5rem_1fr_4.5rem] items-center gap-3 text-sm">
          <span className="text-slate-600 truncate">{r.label}</span>
          <span className="h-5 rounded-full bg-slate-100 overflow-hidden">
            <span
              className={`block h-full rounded-full transition-[width] duration-700 ${r.tone ?? "bg-rail-700"}`}
              style={{ width: `${(r.value / max) * 100}%` }}
            />
          </span>
          <b className="text-right tabular-nums">{format(r.value)}</b>
        </li>
      ))}
    </ul>
  );
}

const langName = (code: string) => LANGS.find((l) => l.code === code)?.english ?? code;

/** Operator view of the impact metrics. Kept in memory only — no audio or transcripts are stored. */
export default function AdminPage() {
  const all = useSessions();
  // Sessions saved by the API (other tabs, other kiosks, earlier visits). null while loading.
  const [saved, setSaved] = useState<boolean | null>(null);
  useEffect(() => {
    void metrics.loadSaved().then(setSaved);
  }, []);
  const kiosk = all.filter((s) => s.mode === "voice");
  const assisted = kiosk.filter((s) => s.helperUsed);
  const voice = kiosk.filter((s) => !s.helperUsed && s.turns > 0);
  const tickets = voice.filter((s) => s.outcome === "ticket");
  const ttt = tickets.map(timeToTicket).filter((x): x is number => x !== undefined);
  const byLang = new Map<string, number>();
  voice.forEach((s) => s.langsUsed.forEach((l) => byLang.set(l, (byLang.get(l) ?? 0) + 1)));

  const voiceConfirm = median(voice.map(timeToConfirm).filter((x): x is number => x !== undefined));
  const formConfirm = median(all.filter((s) => s.mode === "manual").map(timeToConfirm).filter((x): x is number => x !== undefined));

  const tiles = [
    ["Voice-only sessions", String(voice.length)],
    ["Assisted / typed sessions", String(assisted.length)],
    ["Sample tickets · all input routes", String(kiosk.filter(s => s.outcome === "ticket").length)],
    ["Sample tickets · voice only", String(tickets.length)],
    ["Median time · voice only", fmtSeconds(median(ttt))],
    ["Voice-only completion", voice.length ? `${Math.round((tickets.length / voice.length) * 100)}%` : "—"],
    ["Corrections · voice only", String(voice.reduce((n, s) => n + s.corrections, 0))],
    ["Recognition failures · voice only", String(voice.reduce((n, s) => n + s.failures, 0))],
  ];

  return (
    <div className="secondary-page evidence-page min-h-screen bg-slate-100">
      <header className="bg-rail-900 text-white px-4 py-4">
        <div className="max-w-5xl mx-auto flex flex-wrap gap-3 items-center justify-between">
          <h1 className="text-2xl font-extrabold">Bolo Ticket · Booking evidence</h1>
          <nav className="flex gap-4 text-white/90 underline">
            <Link to="/">Kiosk</Link>
            <Link to="/compare">Voice vs form</Link>
          </nav>
        </div>
      </header>
      <main className="max-w-5xl mx-auto p-4 flex flex-col gap-5">
        <div className="evidence-notice"><strong>{saved ? "Saved sessions from this kiosk system" : "Observed in this browser session"}</strong>
          <p className="text-sm">{saved === null ? "Loading saved sessions…" : saved ? "Includes sessions saved by the API (counts and timings only)." : "The API isn't reachable, so only this tab's sessions are shown."}</p><p>These counts describe prototype sessions, not a field study or verified railway performance. Voice-only and helper-assisted sessions are separated. No impact targets are presented as results.</p></div>
        <p className="text-slate-600">
          Session metrics are saved by the API in its database (or kept in this tab when the API is offline). No audio and no transcripts are stored — only counts, timings and the
          final ticket details.
        </p>

        <section className="grid grid-cols-2 md:grid-cols-3 gap-3">
          {tiles.map(([label, value]) => (
            <div key={label} className="bg-white rounded-2xl shadow-sm p-4">
              <div className="text-sm text-slate-500">{label}</div>
              <div className="text-3xl font-extrabold text-rail-900">{value}</div>
            </div>
          ))}
        </section>

        {(byLang.size > 0 || voiceConfirm !== undefined || formConfirm !== undefined) && (
          <details className="evidence-disclosure">
            <summary>Language and timing breakdown</summary>
            <section className="grid md:grid-cols-2 gap-3">
            {byLang.size > 0 && (
              <div className="bg-white rounded-2xl shadow-sm p-4">
                <h2 className="font-bold mb-3">Sessions by language</h2>
                <Bars rows={[...byLang.entries()].sort((a, b) => b[1] - a[1]).map(([l, n]) => ({ label: langName(l), value: n }))} />
              </div>
            )}
            {(voiceConfirm !== undefined || formConfirm !== undefined) && (
              <div className="bg-white rounded-2xl shadow-sm p-4">
                <h2 className="font-bold mb-1">Median time to confirmed details</h2>
                <p className="text-xs text-slate-500 mb-3">Voice kiosk vs the manual form on /compare. Shorter is better.</p>
                <Bars
                  format={(v) => fmtSeconds(v)}
                  rows={[
                    ...(voiceConfirm !== undefined ? [{ label: "🎤 Voice", value: voiceConfirm, tone: "bg-saffron-500" }] : []),
                    ...(formConfirm !== undefined ? [{ label: "⌨ Form", value: formConfirm, tone: "bg-slate-500" }] : []),
                  ]}
                />
              </div>
            )}
            </section>
          </details>
        )}

        <details className="evidence-disclosure">
          <summary>Session details ({all.length})</summary>
          <section className="evidence-table bg-white rounded-2xl shadow-sm overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                {["#", "Input route", "Language(s)", "Turns", "Taps", "Corrections", "Failures", "Helper", "To confirm", "To ticket", "Outcome", "Ticket"].map((h) => (
                  <th key={h} className="px-3 py-2 font-semibold whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {all.length === 0 && (
                <tr>
                  <td colSpan={12} className="px-3 py-6 text-center text-slate-500">
                    No sessions yet. Use the kiosk, then come back here.
                  </td>
                </tr>
              )}
              {[...all].reverse().map((s, i) => (
                <tr key={s.uid ?? s.id} className="border-t border-slate-100">
                  <td className="px-3 py-2">{all.length - i}</td>
                  <td className="px-3 py-2">{s.mode === "manual" ? "Manual form" : s.helperUsed ? "Assisted / typed" : s.turns > 0 ? "Speech, no typing" : "No speech recorded"}</td>
                  <td className="px-3 py-2">{s.langsUsed.map(langName).join(", ")}</td>
                  <td className="px-3 py-2">{s.turns}</td>
                  <td className="px-3 py-2">{s.taps}</td>
                  <td className="px-3 py-2">{s.corrections}</td>
                  <td className="px-3 py-2">{s.failures}</td>
                  <td className="px-3 py-2">{s.helperUsed ? "yes" : "no"}</td>
                  <td className="px-3 py-2">{fmtSeconds(timeToConfirm(s))}</td>
                  <td className="px-3 py-2">{fmtSeconds(timeToTicket(s))}</td>
                  <td className="px-3 py-2">{s.outcome}</td>
                  <td className="px-3 py-2 whitespace-nowrap">
                    {s.order ? `${s.order.dest} · ${s.order.adults}A ${s.order.children}C · ${s.order.cls}` : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </section>
        </details>

        <p className="text-sm text-slate-600">Public prototype telemetry is unverified and may include developer or visitor trials. Export it before a controlled user study; keep participant notes separately.</p>
        <button onClick={() => {
          const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), evidence: "unverified prototype telemetry", sessions: all }, null, 2)], { type: "application/json" });
          const url = URL.createObjectURL(blob); const link = document.createElement("a");
          link.href = url; link.download = "bolo-session-evidence.json"; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
        }} className="self-start rounded-xl bg-rail-900 text-white px-4 py-3 font-semibold">Export session evidence</button>
        <button onClick={() => metrics.clear()} className="self-start rounded-xl border-2 border-red-600 text-red-700 px-4 py-2 font-semibold">
          Clear this view (saved sessions remain)
        </button>
      </main>
    </div>
  );
}
