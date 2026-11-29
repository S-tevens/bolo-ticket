import { useState } from "react";
import { fareFor, formatDate } from "../domain";
import { localName, t } from "../i18n/prompts";
import { ORIGIN } from "../nlu/stationMatcher";
import type { KioskState } from "../kiosk/kioskMachine";

/** The supplied sample artwork, with the current booking shown separately and accessibly. */
export function TicketCard({ state }: { state: KioskState }) {
  const [issuedAt] = useState(() => new Date());
  const { order, lang, ticketNo, payMethod } = state;
  if (!order.dest) return null;
  const fare = fareFor(order);
  const issued = issuedAt.toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" });
  return (
    <figure className="virtual-ticket print-area" aria-label={t("ui.ticketTitle", lang)}>
      <div className="virtual-ticket-artwork">
        <img src="/images/virtual-railway-ticket.png" alt="Sample Indian railway ticket with orange Happy Journey header, perforated edges and a not-valid-for-travel label" width="1774" height="887" />
      </div>
      <figcaption className="virtual-ticket-caption">{t("ui.sampleDisclaimer", lang)}</figcaption>
      <section className="virtual-booking-details" aria-label={t("ui.yourJourney", lang)}>
        <div className="virtual-booking-heading"><h2>{t("ui.yourJourney", lang)}</h2><span>{ticketNo}</span></div>
        <dl>
          <div><dt>{t("ui.from", lang)}</dt><dd>{localName(ORIGIN, lang)} <small>{ORIGIN.code}</small></dd></div>
          <div><dt>{t("ui.to", lang)}</dt><dd>{localName(order.dest, lang)} <small>{order.dest.code}</small></dd></div>
          <div><dt>{t("ui.date", lang)}</dt><dd>{formatDate(order.day, lang, issuedAt)}</dd></div>
          <div><dt>{t("ui.adults", lang)} / {t("ui.children", lang)}</dt><dd>{order.adults ?? 0} / {order.children ?? 0}</dd></div>
          <div><dt>{t("ui.fare", lang)}</dt><dd>₹{fare.total.toLocaleString("en-IN")}</dd></div>
          <div><dt>{t("ui.demoPayment", lang)}</dt><dd>{t(payMethod === "upi" ? "ui.upi" : "ui.cash", lang)}</dd></div>
        </dl>
        <p className="virtual-ticket-issued">{t("ui.issued", lang)}: {issued} IST</p>
        <p className="virtual-ticket-notice">{t("ui.demoNotice", lang)}</p>
      </section>
    </figure>
  );
}
