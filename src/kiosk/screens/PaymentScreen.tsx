import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { BigButton, Bi, Card } from "../../components/ui";
import { CashIcon, CheckIcon, QrIcon } from "../../components/icons";
import { fareFor } from "../../domain";
import { t } from "../../i18n/prompts";
import type { Kiosk } from "../useKiosk";

/** Demo payment. The QR is deliberately not payable; the operator confirms payment on screen. */
export function PaymentScreen({ k }: { k: Kiosk }) {
  const { order, lang, payMethod } = k.state;
  const fare = fareFor(order);
  const [qr, setQr] = useState<string>("");

  useEffect(() => {
    QRCode.toDataURL(`BOLO-TICKET SAMPLE — NOT A PAYMENT REQUEST — amount ${fare.total}`, { margin: 1, width: 280 })
      .then(setQr)
      .catch(() => setQr(""));
  }, [fare.total]);

  return (
    <div className="payment-screen flex flex-col gap-4">
      <Card className="text-center">
        <span className="payment-status">{t("ui.demoPayment", lang)}</span>
        <div className="text-lg text-slate-500"><Bi k="ui.fare" lang={lang} className="items-center" /></div>
        <div className="payment-fare text-6xl font-extrabold text-rail-900 my-2">₹{fare.total}</div>
        <p className="text-sm text-slate-600">{t("ui.noCharge", lang)}</p>
      </Card>

      <p className="text-center font-semibold" role="status">{payMethod ? `${t("ui.selected", lang)}: ${t(payMethod === "upi" ? "ui.upi" : "ui.cash", lang)}` : t("ui.awaitingPayment", lang)}</p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3" role="group" aria-label={t("ui.demoPayment", lang)}>
        <BigButton onClick={() => k.choosePay("upi")} pressed={payMethod === "upi"} tone={payMethod === "upi" ? "primary" : "secondary"} className="min-h-24">
          <QrIcon /> <Bi k="ui.upi" lang={lang} />
        </BigButton>
        <BigButton onClick={() => k.choosePay("cash")} pressed={payMethod === "cash"} tone={payMethod === "cash" ? "primary" : "secondary"} className="min-h-24">
          <CashIcon /> <Bi k="ui.cash" lang={lang} />
        </BigButton>
      </div>

      {payMethod === "upi" && (
        <Card className="flex flex-col items-center gap-2">
          {!qr && <p className="text-sm text-slate-600">{t("ui.sampleQr", lang)}</p>}
          {qr && <img src={qr} alt={t("ui.sampleQr", lang)} className="payment-qr w-56 h-56 opacity-90" />}
          <span className="text-sm font-bold uppercase tracking-wide text-red-700 bg-red-50 rounded px-3 py-1">
            {t("ui.sampleQr", lang)}
          </span>
        </Card>
      )}
      {payMethod === "cash" && (
        <Card className="text-center text-xl">
          <div className="text-sm text-slate-500 mt-1">{t("ui.cashDemo", lang)}</div>
        </Card>
      )}

      {payMethod && (
        <div className="rounded-2xl border-2 border-dashed border-slate-400 p-4 bg-slate-50 no-print">
          <div className="text-sm font-bold uppercase tracking-wide text-slate-500 mb-2">{t("ui.demoPayment", lang)}</div>
          <BigButton onClick={k.paid} disabled={k.issuing} className="w-full bg-emerald-700 hover:bg-emerald-800">
            <CheckIcon /> {k.issuing ? "…" : t("ui.simulatePaid", lang)}
          </BigButton>
        </div>
      )}
    </div>
  );
}
