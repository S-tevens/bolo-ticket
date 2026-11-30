import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { STATIONS, ORIGIN } from "../nlu/stationMatcher";

type Method = "kiosk" | "manual";
type Order = { dest: string; adults: number; children: number; day: string };
type Attempt = {
  method: Method;
  completed: boolean;
  elapsedMs: number;
  order: Order | null;
  correct: boolean | null;
  assistance: boolean;
  input: { speech: boolean; touch: boolean; typing: boolean };
};

const expected: Order = { dest: "PPTA", adults: 1, children: 1, day: "tomorrow" };
const label = { kiosk: "Bolo Ticket kiosk", manual: "Bolo Ticket manual form" };
const field = "ml-2 rounded border border-slate-400 bg-white p-2";
const button = "rounded-lg bg-rail-900 px-4 py-2 font-bold text-white disabled:opacity-40";

export default function PilotPage() {
  const [id, setId] = useState(() => crypto.randomUUID());
  const [first, setFirst] = useState<Method>("kiosk");
  const [start, setStart] = useState<number | null>(null);
  const [stopped, setStopped] = useState<{ elapsedMs: number; completed: boolean } | null>(null);
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const method = attempts.length === 0 ? first : first === "kiosk" ? "manual" : "kiosk";

  function stop(completed: boolean) {
    if (start === null) return;
    setStopped({ elapsedMs: Math.round(performance.now() - start), completed });
    setStart(null);
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!stopped) return;
    const fields = new FormData(event.currentTarget);
    const order = stopped.completed ? {
      dest: String(fields.get("dest")),
      adults: Number(fields.get("adults")),
      children: Number(fields.get("children")),
      day: String(fields.get("day")),
    } : null;
    setAttempts([...attempts, {
      method,
      ...stopped,
      order,
      correct: order ? order.dest === expected.dest && order.adults === expected.adults &&
        order.children === expected.children && order.day === expected.day : null,
      assistance: fields.has("assistance"),
      input: { speech: fields.has("speech"), touch: fields.has("touch"), typing: fields.has("typing") },
    }]);
    setStopped(null);
  }

  function exportTrial() {
    const data = { protocol: "patna-correction-v1", trialId: id, first, expected, attempts };
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `bolo-pilot-${id}.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <main className="mx-auto max-w-3xl space-y-5 p-6 text-rail-900">
      <Link to="/compare" className="underline">Back to comparison</Link>
      <h1 className="text-3xl font-bold">Paired booking pilot</h1>
      <p>Use this facilitator log with a consenting participant. Run both tasks in separate tabs and alternate the starting method between participants. The log stays in this tab. Export before leaving.</p>
      <p className="break-all text-sm">Anonymous trial {id}</p>
      <section className="space-y-2 rounded-xl bg-slate-100 p-4">
        <h2 className="font-bold">Use the same instructions for both attempts</h2>
        <p>Start with two adults to Patliputra Junction, General, today. Enter or say the details. Before confirming, change it to one adult and one child travelling tomorrow. Keep the station unchanged.</p>
        <p>Start timing when the participant begins entering the journey. Stop when they confirm the corrected details, before payment. Record any facilitator help and input methods observed. Opening the microphone alone does not count as speech.</p>
      </section>
      <label>First method
        <select className={field} disabled={start !== null || !!stopped || attempts.length > 0} value={first} onChange={e => setFirst(e.target.value === "manual" ? "manual" : "kiosk")}>
          <option value="kiosk">{label.kiosk}</option><option value="manual">{label.manual}</option>
        </select>
      </label>
      {attempts.length < 2 && (
        <section className="space-y-3">
          <h2 className="text-xl font-bold">{label[method]}</h2>
          <a href={method === "kiosk" ? "/kiosk?pilot=1" : "/compare?pilot=1"} target="_blank" rel="noreferrer" className="block underline">Open {label[method]} in another tab</a>
          {start === null && !stopped && <button className={button} onClick={() => setStart(performance.now())}>Start attempt</button>}
          {start !== null && <div className="flex flex-wrap gap-2">
            <button className={button} onClick={() => stop(true)}>Confirmed journey</button>
            <button className={button} onClick={() => stop(false)}>End incomplete attempt</button>
          </div>}
          {stopped && <form onSubmit={save} className="space-y-3">
            <p>Elapsed time {(stopped.elapsedMs / 1000).toFixed(1)} seconds</p>
            {stopped.completed && <fieldset className="grid gap-2">
              <legend className="font-bold">Copy the confirmed values</legend>
              <label>Destination<select name="dest" required className={field} defaultValue="">
                <option value="" disabled>Choose station</option>
                {STATIONS.filter(s => s.code !== ORIGIN.code).map(s => <option key={s.code} value={s.code}>{s.name}</option>)}
              </select></label>
              <label>Adults<input className={field} name="adults" type="number" min="0" max="10" required /></label>
              <label>Children<input className={field} name="children" type="number" min="0" max="10" required /></label>
              <label>Day<select className={field} name="day" required defaultValue="">
                <option value="" disabled>Choose day</option><option value="today">Today</option><option value="tomorrow">Tomorrow</option>
              </select></label>
            </fieldset>}
            <fieldset className="flex flex-wrap gap-4">
              <legend className="font-bold">Observed during the attempt</legend>
              <label><input type="checkbox" name="speech" /> Speech</label>
              <label><input type="checkbox" name="touch" /> Touch or click</label>
              <label><input type="checkbox" name="typing" /> Typing</label>
              <label><input type="checkbox" name="assistance" /> Facilitator assistance</label>
            </fieldset>
            <button className={button}>Save attempt</button>
          </form>}
        </section>
      )}
      {attempts.length > 0 && <section className="space-y-3 border-t pt-4">
        <ul>{attempts.map(a => <li key={a.method}>{label[a.method]} · {(a.elapsedMs / 1000).toFixed(1)} s · {a.completed ? a.correct ? "Correct" : "Incorrect" : "Incomplete"} · {Object.entries(a.input).filter(([, used]) => used).map(([kind]) => kind).join(" + ") || "No input recorded"}{a.assistance ? " · Assisted" : ""}</li>)}</ul>
        <button className={button} onClick={exportTrial}>Export {attempts.length === 2 ? "paired trial" : "partial trial"}</button>
        {attempts.length === 2 && <button className="ml-3 underline" onClick={() => {
          if (!window.confirm("Start another trial? Export this trial first if you need to keep it.")) return;
          setId(crypto.randomUUID());
          setAttempts([]);
          setFirst(first === "kiosk" ? "manual" : "kiosk");
        }}>Start next trial</button>}
      </section>}
    </main>
  );
}
