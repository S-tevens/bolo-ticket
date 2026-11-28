import { BigButton, Bi, Card } from "../../components/ui";
import { CalendarIcon, CheckIcon, EditIcon, PersonIcon, PinIcon, RupeeIcon, TrainIcon } from "../../components/icons";
import { fareFor, formatDate, trainsFor } from "../../domain";
import { localName, t } from "../../i18n/prompts";
import { ORIGIN } from "../../nlu/stationMatcher";
import type { Kiosk } from "../useKiosk";

/** Read-back before payment: every detail shown big, with icons. */
export function ConfirmScreen({ k }: { k: Kiosk }) {
  const { state } = k;
  const { order, lang } = state;
  if (!order.dest) return null;
  const fare = fareFor(order);
  const Row = ({ icon, label, children }: { icon: React.ReactNode; label: React.ReactNode; children: React.ReactNode }) => (
    <div className="flex items-center gap-4 py-3 border-b last:border-0 border-slate-100">
      <span className="text-rail-700">{icon}</span>
      <span className="w-28 text-lg text-slate-500">{label}</span>
      <span className="flex-1 text-2xl sm:text-3xl font-extrabold text-rail-900">{children}</span>
    </div>
  );
  return (
    <div className="flex flex-col gap-4">
      <Card>
        <Row icon={<PinIcon />} label={<Bi k="ui.from" lang={lang} />}>
          {localName(ORIGIN, lang)} <span className="text-base font-normal text-slate-500">({ORIGIN.code})</span>
        </Row>
        <Row icon={<PinIcon className="w-8 h-8 text-saffron-600" />} label={<Bi k="ui.to" lang={lang} />}>
          {localName(order.dest, lang)} <span className="text-base font-normal text-slate-500">({order.dest.name}, {order.dest.code})</span>
        </Row>
        <Row icon={<CalendarIcon />} label={<Bi k="ui.date" lang={lang} />}>
          {t(order.timePref === "tonight" ? "tonight" : order.day, lang)}, {formatDate(order.day, lang)}
        </Row>
        <Row icon={<PersonIcon />} label={<span>{t("ui.adults", lang)} / {t("ui.children", lang)}</span>}>
          <span className="inline-flex items-center gap-1">
            {Array.from({ length: order.adults ?? 0 }).map((_, i) => <PersonIcon key={`a${i}`} className="w-8 h-8" />)}
            {Array.from({ length: order.children ?? 0 }).map((_, i) => <PersonIcon key={`c${i}`} child className="w-7 h-7 text-saffron-600" />)}
          </span>{" "}
          {order.adults} + {order.children}
        </Row>
        <Row icon={<TrainIcon />} label={<Bi k="ui.class" lang={lang} />}>
          {t(order.cls === "GEN" ? "classGEN" : "classSL", lang)}
        </Row>
        <Row icon={<RupeeIcon />} label={<Bi k="ui.fare" lang={lang} />}>
          ₹{fare.total}
          <span className="block text-base font-normal text-slate-500">
            ₹{fare.perAdult} × {order.adults}
            {order.children ? ` + ₹${fare.perChild} × ${order.children}` : ""} · demo fare
          </span>
        </Row>
        <p className="mt-3 rounded-xl bg-amber-50 border border-amber-300 px-4 py-3 text-lg font-semibold text-amber-900">
          ⚠ {t("noSeat", lang)}
          {lang !== "en" && <span className="block text-sm font-normal">{t("noSeat", "en")}</span>}
        </p>
      </Card>

      {state.showTrains && <SampleTrains k={k} />}

      <div className="grid grid-cols-2 gap-4">
        <BigButton onClick={k.confirmYes} className="min-h-20">
          <CheckIcon /> <Bi k="ui.yes" lang={lang} />
        </BigButton>
        <BigButton onClick={k.confirmNo} tone="secondary" className="min-h-20">
          <EditIcon /> <Bi k="ui.change" lang={lang} />
        </BigButton>
      </div>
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
        <span className="text-xs font-bold uppercase tracking-wide bg-slate-200 text-slate-600 rounded px-2 py-1">Sample · fictional</span>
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
