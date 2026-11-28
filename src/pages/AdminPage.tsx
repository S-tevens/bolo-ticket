import { Link } from "react-router-dom";
import { fmtSeconds, metrics, timeToConfirm, timeToTicket, useSessions } from "../metrics/metricsStore";
import { LANGS } from "../types";

const median = (xs: number[]) => {
  if (!xs.length) return undefined;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

const langName = (code: string) => LANGS.find((l) => l.code === code)?.english ?? code;

/** Operator view of the impact metrics. Kept in memory only — no audio or transcripts are stored. */
export default function AdminPage() {
  const all = useSessions();
  const voice = all.filter((s) => s.mode === "voice");
  const tickets = voice.filter((s) => s.outcome === "ticket");
  const unaided = tickets.filter((s) => !s.helperUsed);
  const ttt = tickets.map(timeToTicket).filter((x): x is number => x !== undefined);
  const byLang = new Map<string, number>();
  voice.forEach((s) => s.langsUsed.forEach((l) => byLang.set(l, (byLang.get(l) ?? 0) + 1)));

  const tiles = [
    ["Voice sessions", String(voice.length)],
    ["Tickets issued", String(tickets.length)],
    ["Median time to ticket", fmtSeconds(median(ttt))],
    ["Completed without helper", tickets.length ? `${Math.round((unaided.length / tickets.length) * 100)}%` : "—"],
    ["Corrections", String(voice.reduce((n, s) => n + s.corrections, 0))],
    ["Recognition failures", String(voice.reduce((n, s) => n + s.failures, 0))],
  ];

  return (
    <div className="min-h-screen bg-slate-100">
      <header className="bg-rail-900 text-white px-4 py-4">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <h1 className="text-2xl font-extrabold">Bolo Ticket · Admin</h1>
          <nav className="flex gap-4 text-white/90 underline">
            <Link to="/">Kiosk</Link>
            <Link to="/compare">Voice vs form</Link>
          </nav>
        </div>
      </header>
      <main className="max-w-5xl mx-auto p-4 flex flex-col gap-5">
        <p className="text-slate-600">
          Session metrics are kept in memory for this browser tab only. No audio and no transcripts are stored — only counts, timings and the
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

        {byLang.size > 0 && (
          <section className="bg-white rounded-2xl shadow-sm p-4">
            <h2 className="font-bold mb-2">Sessions by language</h2>
            <div className="flex flex-wrap gap-2">
              {[...byLang.entries()].map(([l, n]) => (
                <span key={l} className="rounded-full bg-rail-100 px-3 py-1">
                  {langName(l)}: <b>{n}</b>
                </span>
              ))}
            </div>
          </section>
        )}

        <section className="bg-white rounded-2xl shadow-sm overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                {["#", "Mode", "Language(s)", "Turns", "Taps", "Corrections", "Failures", "Helper", "To confirm", "To ticket", "Outcome", "Ticket"].map((h) => (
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
              {[...all].reverse().map((s) => (
                <tr key={s.id} className="border-t border-slate-100">
                  <td className="px-3 py-2">{s.id}</td>
                  <td className="px-3 py-2">{s.mode}</td>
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

        <button onClick={() => metrics.clear()} className="self-start rounded-xl border-2 border-red-600 text-red-700 px-4 py-2 font-semibold">
          Reset metrics
        </button>
      </main>
    </div>
  );
}
