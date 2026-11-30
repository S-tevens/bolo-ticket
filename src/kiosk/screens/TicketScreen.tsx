import { BigButton, Bi, Card } from "../../components/ui";
import { CheckIcon, PrintIcon } from "../../components/icons";
import { TicketCard } from "../../components/TicketCard";
import { t } from "../../i18n/prompts";
import { SampleTrains } from "./ConfirmScreen";
import type { Kiosk } from "../useKiosk";

/** Printable ticket, then the mic stays open for quick station questions. */
export function TicketScreen({ k }: { k: Kiosk }) {
  const { lang, helpAnswer } = k.state;
  return (
    <div className="issued-ticket-screen flex flex-col gap-4">
      <div className="ticket-success no-print"><CheckIcon className="w-7 h-7" /><div><strong>{t("ui.paymentComplete", lang)}</strong><p>{t("ui.printHint", lang)}</p></div></div>
      <TicketCard state={k.state} />
      <div className="issued-ticket-actions grid grid-cols-1 sm:grid-cols-2 gap-3 no-print">
        <BigButton onClick={() => window.print()}>
          <PrintIcon /> <Bi k="ui.printPdf" lang={lang} />
        </BigButton>
        <BigButton onClick={k.newTicket} tone="secondary">
          <Bi k="ui.newTicket" lang={lang} />
        </BigButton>
      </div>
      <Card className="issued-ticket-help no-print">
        <div className="text-lg text-slate-500 mb-1">{t("helpPrompt", lang)}</div>
        {helpAnswer && <div className="text-2xl font-bold text-rail-900">{helpAnswer}</div>}
        <details className="sample-disclosure"><summary>{t("ui.sampleInfo", lang)}</summary><SampleTrains k={k} /></details>
      </Card>
    </div>
  );
}
