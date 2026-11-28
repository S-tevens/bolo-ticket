import { fareFor, formatDate, trainsFor } from "../domain";
import { localName, t } from "../i18n/prompts";
import { ORIGIN } from "../nlu/stationMatcher";
import type { KioskState } from "../kiosk/kioskMachine";

/** Printable demo ticket. Platform/time are kept in a separate box labelled as sample information. */
export function TicketCard({ state }: { state: KioskState }) {
  const { order, lang, ticketNo } = state;
  if (!order.dest) return null;
  const fare = fareFor(order);
  const train = trainsFor(order.dest.code, order.timePref, order.day)[0];
  const issued = new Date().toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });

  return (
    <div className="print-area bg-white rounded-3xl shadow-lg overflow-hidden border-2 border-rail-800">
      <div className="bg-red-600 text-white text-center font-extrabold tracking-widest py-2 text-lg">DEMO — NOT VALID FOR TRAVEL</div>
      <div className="p-5 sm:p-6">
        <div className="flex justify-between items-start">
          <div>
            <div className="text-sm uppercase tracking-wide text-slate-500">Unreserved ticket · Bolo Ticket</div>
            <div className="font-mono text-lg">{ticketNo}</div>
          </div>
          <div className="text-right text-sm text-slate-500">Issued {issued}</div>
        </div>

        <div className="flex items-center justify-between my-5 gap-2">
          <div>
            <div className="text-4xl font-extrabold">{ORIGIN.code}</div>
            <div className="text-lg">{ORIGIN.name}</div>
            <div className="text-lg text-slate-600">{localName(ORIGIN, lang)}</div>
          </div>
          <div className="text-4xl text-slate-400">→</div>
          <div className="text-right">
            <div className="text-4xl font-extrabold">{order.dest.code}</div>
            <div className="text-lg">{order.dest.name}</div>
            <div className="text-lg text-slate-600">{localName(order.dest, lang)}</div>
          </div>
        </div>

        <dl className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
          {[
            ["Date", formatDate(order.day, "en")],
            ["Class", order.cls === "GEN" ? "General (UR)" : "Sleeper"],
            ["Adult / Child", `${order.adults} / ${order.children}`],
            ["Fare (demo)", `₹${fare.total}`],
          ].map(([label, value]) => (
            <div key={label} className="bg-rail-100 rounded-xl p-3">
              <dt className="text-xs uppercase tracking-wide text-slate-500">{label}</dt>
              <dd className="text-xl font-bold">{value}</dd>
            </div>
          ))}
        </dl>

        <p className="mt-4 text-sm text-slate-600">{t("noSeat", "en")} Valid for the journey date only.</p>

        <div className="mt-4 rounded-xl border-2 border-dashed border-slate-300 p-4">
          <div className="text-xs font-bold uppercase tracking-wide text-slate-500 mb-1">{t("ui.sampleInfo", "en")} — fictional, not part of the ticket</div>
          {train ? (
            <div className="flex flex-wrap items-baseline gap-x-6 gap-y-1">
              <span className="text-lg font-semibold">{train.number} {train.name}</span>
              <span className="text-2xl font-extrabold">{train.departs}</span>
              <span className="text-2xl font-extrabold">Platform {train.platform}</span>
            </div>
          ) : (
            <div className="text-lg">No sample train for this station — ask at the enquiry counter.</div>
          )}
        </div>
      </div>
    </div>
  );
}
