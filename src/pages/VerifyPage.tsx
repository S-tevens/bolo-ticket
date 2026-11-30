// What a ticket checker sees after scanning the QR code on a Bolo Ticket: the server confirms the
// booking exists and its signature matches, so an edited or made-up ticket shows as not valid.
import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { api, type Verification } from "../api";

type State = { kind: "loading" } | { kind: "offline" } | { kind: "done"; result: Verification };

const REASONS: Record<string, string> = {
  "not-found": "No ticket with this number was issued by this kiosk system.",
  "bad-signature": "The ticket number exists, but the code doesn't match. The ticket may have been altered.",
};

const fmtDate = (iso: string) => new Date(`${iso}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

export default function VerifyPage() {
  const { id = "" } = useParams();
  const [params] = useSearchParams();
  const sig = params.get("s") ?? "";
  const [state, setState] = useState<State>({ kind: "loading" });

  useEffect(() => {
    let live = true;
    setState({ kind: "loading" });
    api.verifyTicket(id, sig).then((result) => live && setState(result ? { kind: "done", result } : { kind: "offline" }));
    return () => {
      live = false;
    };
  }, [id, sig]);

  return (
    <div className="secondary-page verification-page min-h-screen bg-slate-100 flex flex-col">
      <header className="bg-rail-900 text-white px-4 py-4">
        <div className="max-w-xl mx-auto flex items-center justify-between">
          <h1 className="text-xl font-extrabold">Bolo Ticket · Ticket check</h1>
          <span className="rounded bg-red-600 px-2 py-0.5 text-xs font-bold">SAMPLE</span>
        </div>
      </header>
      <main className="flex-1 w-full max-w-xl mx-auto p-4 flex flex-col gap-4">
        <p className="font-mono text-slate-600 text-center">{id}</p>

        {state.kind === "loading" && <div className="rounded-2xl bg-white p-8 text-center text-slate-500" role="status">Checking…</div>}

        {state.kind === "offline" && (
          <div className="rounded-2xl border-2 border-amber-400 bg-amber-50 p-6 text-center" role="alert">
            <div className="text-2xl font-extrabold text-amber-900">Can't check right now</div>
            <p className="mt-2 text-amber-900">The ticket service isn't reachable. Try again when the connection is back.</p>
          </div>
        )}

        {state.kind === "done" && state.result.status === "invalid" && (
          <div className="rounded-2xl border-2 border-red-500 bg-red-50 p-6 text-center" role="alert">
            <div className="text-5xl" aria-hidden>✗</div>
            <div className="text-3xl font-extrabold text-red-800">Not valid</div>
            <p className="mt-2 text-red-900">{REASONS[state.result.reason]}</p>
          </div>
        )}

        {state.kind === "done" && state.result.status === "valid" && (
          <>
            <div className="rounded-2xl border-2 border-emerald-500 bg-emerald-50 p-6 text-center" role="status">
              <div className="text-5xl text-emerald-700" aria-hidden>✓</div>
              <div className="text-3xl font-extrabold text-emerald-800">Verified sample ticket</div>
              <p className="mt-1 text-emerald-900">Issued by this Bolo Ticket system. Sample only. Not valid for travel.</p>
            </div>
            <dl className="rounded-2xl bg-white p-5 grid grid-cols-2 gap-4">
              {[
                ["From", `${state.result.ticket.origin.name} (${state.result.ticket.origin.code})`],
                ["To", `${state.result.ticket.dest.name} (${state.result.ticket.dest.code})`],
                ["Journey date", fmtDate(state.result.ticket.travelDate)],
                ["Passengers", `${state.result.ticket.adults} adult · ${state.result.ticket.children} child`],
                ["Class", state.result.ticket.cls === "GEN" ? "General (unreserved)" : state.result.ticket.cls],
                ["Fare (sample)", `₹${state.result.ticket.fare.total.toLocaleString("en-IN")}`],
                ["Paid by", `Simulated ${state.result.ticket.payMethod.toUpperCase()}`],
                ["Issued", new Date(state.result.ticket.issuedAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" }) + " IST"],
              ].map(([label, value]) => (
                <div key={label}>
                  <dt className="text-xs uppercase tracking-wide text-slate-500">{label}</dt>
                  <dd className="text-lg font-bold text-slate-900">{value}</dd>
                </div>
              ))}
            </dl>
          </>
        )}

        <Link to="/" className="text-center underline text-slate-600 mt-2">
          Back to the kiosk
        </Link>
      </main>
    </div>
  );
}
