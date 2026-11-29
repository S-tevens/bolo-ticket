import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { fareFor, formatDate } from "../domain";
import { localName, t } from "../i18n/prompts";
import { TrainIcon } from "./icons";
import { ORIGIN } from "../nlu/stationMatcher";
import type { KioskState } from "../kiosk/kioskMachine";

/** A paper-style souvenir of the completed demo booking, never a travel authority. */
export function TicketCard({ state }: { state: KioskState }) {
  const [issuedAt] = useState(() => new Date());
  const { order, lang, ticketNo, payMethod, ticketSig } = state;
  const verifyUrl = ticketNo && ticketSig ? `${window.location.origin}/verify/${ticketNo}?s=${ticketSig}` : null;
  const [qr, setQr] = useState("");
  useEffect(() => {
    if (!verifyUrl) return setQr("");
    QRCode.toDataURL(verifyUrl, { margin: 1, width: 160, color: { dark: "#3e3a4d", light: "#f6f4ec" } })
      .then(setQr)
      .catch(() => setQr(""));
  }, [verifyUrl]);
  if (!order.dest) return null;
  const fare = fareFor(order);
  const dateOptions: Intl.DateTimeFormatOptions = { timeZone: "Asia/Kolkata", day: "2-digit", month: "2-digit", year: "numeric" };
  const travelDate = new Date(issuedAt);
  if (order.day === "tomorrow") travelDate.setDate(travelDate.getDate() + 1);
  const issuedDate = issuedAt.toLocaleDateString("en-GB", dateOptions);
  const issuedTime = issuedAt.toLocaleTimeString("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", hour12: false });

  return (
    <div className="ticket-desk">
      <div className="paper-ticket print-area" aria-label={t("ui.ticketTitle", lang)}>
        <div className="ticket-feed ticket-feed-left" aria-hidden="true">{Array.from({ length: 7 }, (_, i) => <i key={i} />)}</div>
        <div className="ticket-feed ticket-feed-right" aria-hidden="true">{Array.from({ length: 7 }, (_, i) => <i key={i} />)}</div>
        <div className="paper-ticket-content">
          <header className="paper-ticket-header">
            <div className="ticket-happy"><span lang="hi">शुभ यात्रा</span><strong>HAPPY JOURNEY</strong></div>
            <span className="ticket-brand-seal" aria-hidden="true"><TrainIcon className="w-7 h-7" /></span>
            <div className="ticket-serial"><small>BOLO TICKET</small><strong>{ticketNo}</strong></div>
          </header>
          <div className="ticket-ink">
            <div className="ticket-watermark" aria-hidden="true">DEMO</div>
            <div className="ticket-fare-line"><strong>₹ {fare.total.toLocaleString("en-IN")}/−</strong><span>GENERAL / UR</span></div>
            <div className="ticket-reference"><span>BOOKING: {ticketNo}</span><span>{ORIGIN.code} → {order.dest.code}</span></div>
            <div className="paper-ticket-route">
              <div><span className="ticket-field-label">{t("ui.from", lang)} / FROM</span><strong>{ORIGIN.name.toUpperCase()}</strong>{lang !== "en" && <span className="ticket-local-name">{localName(ORIGIN, lang)}</span>}</div>
              <div><span className="ticket-field-label">{t("ui.to", lang)} / TO</span><strong>{order.dest.name.toUpperCase()}</strong>{lang !== "en" && <span className="ticket-local-name">{localName(order.dest, lang)}</span>}</div>
            </div>
            <div className="ticket-service-line"><strong>SECOND CLASS · {t("classGEN", lang)}</strong><span>UNRESERVED</span></div>
            <p className="paper-travel-date">JOURNEY DATE: <b>{travelDate.toLocaleDateString("en-GB", dateOptions)}</b><span>{formatDate(order.day, lang, issuedAt)}</span></p>
            <dl className="paper-passengers">
              <div><dt>{t("ui.adults", lang)}</dt><dd>{String(order.adults ?? 0).padStart(2, "0")}</dd></div>
              <div><dt>{t("ui.children", lang)}</dt><dd>{String(order.children ?? 0).padStart(2, "0")}</dd></div>
              <div><dt>{t("ui.fare", lang)}</dt><dd>₹{fare.total.toLocaleString("en-IN")}</dd></div>
            </dl>
            <p className="paper-seat-note">{t("noSeat", lang)}</p>
            <div className="paper-ticket-bottom"><div><span>{t("ui.issued", lang)}: {issuedDate} {issuedTime} IST</span><span>PAY MODE: DEMO {payMethod === "upi" ? "UPI" : payMethod === "cash" ? "CASH" : "PAYMENT"}</span></div><span className="paper-demo-stamp">DEMO<br />COPY</span>
              {qr && verifyUrl ? (
                <a href={verifyUrl} className="ticket-qr" title="Scan to check this ticket" aria-label={`Check ticket ${ticketNo}`}>
                  <img src={qr} alt={`QR code to check ticket ${ticketNo}`} width={80} height={80} />
                  <span>SCAN TO VERIFY</span>
                </a>
              ) : (
                !ticketSig && <span className="ticket-offline">OFFLINE ISSUE<br />NOT VERIFIABLE</span>
              )}
            </div>
          </div>
          <div className="paper-ticket-warning">{t("ui.demoNotice", lang)}<span>DEMO · NOT VALID FOR TRAVEL</span></div>
        </div>
        <span className="ticket-margin-text" aria-hidden="true">BOLO TICKET · SOUVENIR COPY</span>
      </div>
    </div>
  );
}
