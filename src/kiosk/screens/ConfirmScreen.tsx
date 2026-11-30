import { useState, type ReactNode } from "react";
import { BigButton, Bi, Card } from "../../components/ui";
import { CalendarIcon, CheckIcon, EditIcon, PersonIcon, TrainIcon } from "../../components/icons";
import { fareFor, formatDate, trainsFor } from "../../domain";
import { localName, t, type PhraseKey } from "../../i18n/prompts";
import { ORIGIN } from "../../nlu/stationMatcher";
import type { Kiosk } from "../useKiosk";

type EditableField = "destination" | "passengers" | "date";
const EDIT_LABELS: Record<EditableField, PhraseKey> = { destination: "ui.editDestination", passengers: "ui.editPeople", date: "ui.editDate" };
const EDIT_HINTS: Record<EditableField, PhraseKey> = { destination: "ui.newDestination", passengers: "ui.newPeople", date: "ui.newDate" };

export function ConfirmScreen({ k }: { k: Kiosk }) {
  const [editing, setEditing] = useState<EditableField | null>(null);
  const [change, setChange] = useState("");
  const { order, lang } = k.state;
  if (!order.dest) return null;
  const fare = fareFor(order);
  const edit = (field: EditableField) => { setEditing(editing === field ? null : field); setChange(""); };
  const Row = ({ icon, label, children, field }: { icon: ReactNode; label: PhraseKey; children: ReactNode; field?: EditableField }) => (
    <div className="confirm-detail">
      <span className="detail-icon">{icon}</span>
      <div><span className="detail-label">{t(label, lang)}</span><div className="detail-value">{children}</div></div>
      {field && <button className="detail-edit" onClick={() => edit(field)} aria-label={t(EDIT_LABELS[field], lang)} aria-expanded={editing === field}><EditIcon className="w-5 h-5" /><span>{t(EDIT_LABELS[field], lang)}</span></button>}
    </div>
  );
  return (
    <div className="confirmation-screen flex flex-col gap-4">
      <div className="confirmation-route"><span className="eyebrow">{t("ui.from", lang)}</span><p>{localName(ORIGIN, lang)} · {ORIGIN.code}</p><h2>{localName(order.dest, lang)}</h2><span className="text-sm text-slate-600">{localName(order.dest, lang) !== order.dest.name ? `${order.dest.name} · ` : ""}{order.dest.code}</span>
        <button className="route-edit" onClick={() => edit("destination")} aria-expanded={editing === "destination"}><EditIcon className="w-4 h-4" />{t("ui.editDestination", lang)}</button>
      </div>
      {editing && <form className="detail-edit-form no-print" onSubmit={e => { e.preventDefault(); if (change.trim()) { k.helperSubmit(change); setEditing(null); } }}>
        <label htmlFor="ticket-change">{t(EDIT_LABELS[editing], lang)}<small>{t(EDIT_HINTS[editing], lang)}</small></label>
        <div className="edit-form-controls"><input autoFocus id="ticket-change" value={change} onChange={e => setChange(e.target.value)} required /><button type="submit">{t("ui.save", lang)}</button><button type="button" onClick={() => setEditing(null)}>{t("ui.cancelEdit", lang)}</button></div>
      </form>}
      <Card className="confirmation-details">
        <Row icon={<PersonIcon />} label="ui.people" field="passengers">{order.adults} {t("ui.adults", lang)} · {order.children} {t("ui.children", lang)}</Row>
        <Row icon={<CalendarIcon />} label="ui.date" field="date">{t(order.timePref === "tonight" ? "tonight" : order.day, lang)} · {formatDate(order.day, lang)}</Row>
        <Row icon={<TrainIcon />} label="ui.class">{t("classGEN", lang)}</Row>
        <div className="confirm-total"><div><span>{t("ui.fare", lang)}</span><small>₹{fare.perAdult} × {order.adults}{order.children ? ` + ₹${fare.perChild} × ${order.children}` : ""}</small></div><strong>₹{fare.total}</strong></div>
        <p className="seat-note">{t("noSeat", lang)}</p>
      </Card>
      {k.state.showTrains && <details className="sample-disclosure"><summary>{t("ui.sampleInfo", lang)}</summary><SampleTrains k={k} /></details>}
      <BigButton onClick={k.confirmYes} className="w-full"><CheckIcon /><Bi k="ui.confirmContinue" lang={lang} /></BigButton>
    </div>
  );
}

/** Sample trains, shown separately and labelled as fictional. */
export function SampleTrains({ k }: { k: Kiosk }) {
  const { order, lang } = k.state;
  const trains = trainsFor(order.dest?.code, order.timePref, order.day).slice(0, 3);
  return (
    <Card className="border-2 border-dashed border-slate-300">
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-xl font-bold text-slate-700">
          <Bi k="ui.sampleTrains" lang={lang} />
        </h3>
        <span className="text-xs font-bold uppercase tracking-wide bg-slate-200 text-slate-600 rounded px-2 py-1">{t("ui.sampleDisclaimer", lang)}</span>
      </div>
      {trains.length ? (
        <ul className="divide-y divide-slate-200">
          {trains.map((tr) => (
            <li key={tr.number} className="py-2 flex items-center gap-3 text-lg">
              <TrainIcon className="w-6 h-6 text-slate-500" />
              <span className="font-mono text-slate-500">{tr.number}</span>
              <span className="flex-1 font-semibold">{tr.name}</span>
              <span className="font-bold text-xl">{tr.departs}</span>
              <span className="rounded-lg bg-rail-800 text-white px-2 py-1 text-sm font-bold">PF {tr.platform}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-lg text-slate-600">{t("ticketReadyNoTrain", lang)}</p>
      )}
    </Card>
  );
}
