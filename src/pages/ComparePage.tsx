import { useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { fmtSeconds, metrics, timeToConfirm, useSessions, type OrderSummary, type SessionMetrics } from "../metrics/metricsStore";
import { ORIGIN, STATIONS } from "../nlu/stationMatcher";

/**
 * Same task as the kiosk, done the old way: a manual form over the same station data.
 * Times both flows from first input to confirmed request and checks they produce the same details.
 */
export default function ComparePage() {
  const sessions = useSessions();
  const lastVoice = useMemo(
    () => [...sessions].reverse().find((s) => s.mode === "voice" && !s.helperUsed && s.turns > 0 && s.confirmedAt && s.order),
    [sessions],
  );

  const [stationQuery, setStationQuery] = useState("");
  const [dest, setDest] = useState("");
  const [adults, setAdults] = useState(1);
  const [children, setChildren] = useState(0);
  const [cls, setCls] = useState("GEN");
  const [day, setDay] = useState("today");
  const [result, setResult] = useState<SessionMetrics | null>(null);
  const startedAt = useRef<number | null>(null);
  const interactions = useRef(0);

  const touch = () => {
    if (startedAt.current === null) startedAt.current = Date.now();
    interactions.current += 1;
  };

  const stations = useMemo(() => STATIONS.filter((s) => s.code !== ORIGIN.code).sort((a, b) => a.name.localeCompare(b.name)), []);

  const query = stationQuery.trim().toLowerCase();
  const matchingStations = stations.filter(s => !query || s.code.toLowerCase().includes(query) || s.name.toLowerCase().includes(query));
  const visibleStations = matchingStations.slice(0, 50);
  const selectedStation = stations.find(s => s.code === dest);
  if (selectedStation && !visibleStations.some(s => s.code === dest)) visibleStations.unshift(selectedStation);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!dest || startedAt.current === null) return;
    const order: OrderSummary = { dest, adults, children, cls, day };
    setResult(metrics.recordManual(startedAt.current, interactions.current, order));
  };

  const restart = () => {
    setDest("");
    setStationQuery("");
    setAdults(1);
    setChildren(0);
    setCls("GEN");
    setDay("today");
    setResult(null);
    startedAt.current = null;
    interactions.current = 0;
  };

  const voiceMs = lastVoice ? timeToConfirm(lastVoice) : undefined;
  const manualMs = result ? timeToConfirm(result) : undefined;
  const same = (a?: OrderSummary, b?: OrderSummary) =>
    !!a && !!b && a.dest === b.dest && a.adults === b.adults && a.children === b.children && a.cls === b.cls && a.day === b.day;

  const label = "block text-lg font-semibold text-slate-700 mb-1";
  const field = "w-full min-h-12 rounded-xl border-2 border-slate-300 px-3 text-lg bg-white";

  return (
    <div className="secondary-page comparison-page min-h-screen bg-slate-100">
      <header className="bg-rail-900 text-white px-4 py-4">
        <div className="max-w-5xl mx-auto flex flex-wrap gap-3 items-center justify-between">
          <h1 className="text-2xl font-extrabold">Voice vs manual form</h1>
          <nav className="flex gap-4 text-white/90 underline">
            <Link to="/">Kiosk</Link>
            <Link to="/compare/pilot">Paired usability pilot</Link>
            <Link to="/admin">Admin</Link>
          </nav>
        </div>
      </header>

      <main className="max-w-5xl mx-auto p-4 grid md:grid-cols-2 gap-5">
        <section className="bg-white rounded-2xl shadow-sm p-5">
          <h2 className="text-xl font-bold mb-1">Manual ticket form</h2>
          <p className="text-slate-500 mb-4">The timer starts at your first click or key press. From: {ORIGIN.name} ({ORIGIN.code}).</p>
          <form onSubmit={submit} onClickCapture={touch} onKeyDownCapture={touch} className="flex flex-col gap-4">
            <label>
              <span className={label}>Search stations</span>
              <input value={stationQuery} onChange={e => setStationQuery(e.target.value)} className={field} placeholder="Station name or code" />
            </label>
            <label>
              <span className={label}>Destination station</span>
              <select value={dest} onChange={(e) => setDest(e.target.value)} className={field} required>
                <option value="">— Select a station ({matchingStations.length} matches) —</option>
                {visibleStations.map((s) => (
                  <option key={s.code} value={s.code}>
                    {s.name} ({s.code}){s.state ? `, ${s.state}` : ""}
                  </option>
                ))}
              </select>
              {matchingStations.length > 50 && <small>Showing 50 results. Search by name or code to narrow them down.</small>}
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label>
                <span className={label}>Adults</span>
                <input type="number" min={0} max={10} value={adults} onChange={(e) => setAdults(Number(e.target.value))} className={field} />
              </label>
              <label>
                <span className={label}>Children (5–11)</span>
                <input type="number" min={0} max={10} value={children} onChange={(e) => setChildren(Number(e.target.value))} className={field} />
              </label>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <label>
                <span className={label}>Class</span>
                <select value={cls} onChange={(e) => setCls(e.target.value)} className={field}>
                  <option value="GEN">General (unreserved)</option>
                </select>
              </label>
              <label>
                <span className={label}>Journey date</span>
                <select value={day} onChange={(e) => setDay(e.target.value)} className={field}>
                  <option value="today">Today</option>
                  <option value="tomorrow">Tomorrow</option>
                </select>
              </label>
            </div>
            {!result ? (
              <button type="submit" className="min-h-14 rounded-xl bg-rail-800 text-white text-xl font-bold">Confirm request</button>
            ) : (
              <button type="button" onClick={restart} className="min-h-14 rounded-xl border-2 border-rail-800 text-rail-800 text-xl font-bold">
                Try the form again
              </button>
            )}
          </form>
        </section>

        <section className="flex flex-col gap-4">
          <div className="bg-white rounded-2xl shadow-sm p-5">
            <h2 className="text-xl font-bold mb-3">Observed result</h2><p className="text-sm text-slate-600 mb-3">Helper-typed sessions are excluded. Compare identical journeys. This measures interaction time, not station queue time.</p>
            <div className="grid grid-cols-2 gap-3 text-center">
              <Stat title="Voice (last unassisted request)" time={fmtSeconds(voiceMs)} sub={lastVoice ? `${lastVoice.turns} spoken turns · ${lastVoice.taps} taps` : "No voice request yet"} />
              <Stat title="Manual form" time={fmtSeconds(manualMs)} sub={result ? `${result.taps} clicks / key presses` : "Fill the form →"} />
            </div>
            {voiceMs !== undefined && manualMs !== undefined && same(lastVoice?.order, result?.order) && (
              <p className="mt-4 text-lg">
                {voiceMs < manualMs ? (
                  <>Voice was <b>{fmtSeconds(manualMs - voiceMs)}</b> faster.</>
                ) : (
                  <>The form was <b>{fmtSeconds(voiceMs - manualMs)}</b> faster this time.</>
                )}
              </p>
            )}
          </div>

          <div className="bg-white rounded-2xl shadow-sm p-5">
            <h2 className="text-xl font-bold mb-2">Do both produce the same ticket details?</h2>
            {lastVoice?.order && result?.order ? (
              <>
                <Details title="Voice" o={lastVoice.order} />
                <Details title="Form" o={result.order} />
                <p className={`mt-3 text-lg font-bold ${same(lastVoice.order, result.order) ? "text-emerald-700" : "text-red-700"}`}>
                  {same(lastVoice.order, result.order) ? "✓ Identical details" : "✗ Details differ"}
                </p>
              </>
            ) : (
              <p className="text-slate-500">
                Run the sample request on the <Link to="/" className="underline">kiosk</Link> (confirm it), then fill the form with the same details.
              </p>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}

function Stat({ title, time, sub }: { title: string; time: string; sub: string }) {
  return (
    <div className="rounded-xl bg-rail-100 p-4">
      <div className="text-sm text-slate-500">{title}</div>
      <div className="text-4xl font-extrabold text-rail-900">{time}</div>
      <div className="text-sm text-slate-600">{sub}</div>
    </div>
  );
}

function Details({ title, o }: { title: string; o: OrderSummary }) {
  return (
    <div className="flex gap-3 text-lg">
      <span className="w-16 text-slate-500">{title}</span>
      <span className="font-mono">
        {ORIGIN.code} → {o.dest} · {o.adults} adult(s), {o.children} child(ren) · {o.cls} · {o.day}
      </span>
    </div>
  );
}
