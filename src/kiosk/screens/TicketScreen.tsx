import { BigButton, Bi, Card } from "../../components/ui";
import { PrintIcon } from "../../components/icons";
import { TicketCard } from "../../components/TicketCard";
import { t } from "../../i18n/prompts";
import type { Kiosk } from "../useKiosk";

/** Printable ticket, then the mic stays open for quick station questions. */
export function TicketScreen({ k }: { k: Kiosk }) {
  const { lang, helpAnswer } = k.state;
  return (
    <div className="flex flex-col gap-4">
      <TicketCard state={k.state} />
      <div className="grid grid-cols-2 gap-4 no-print">
        <BigButton onClick={() => window.print()}>
          <PrintIcon /> <Bi k="ui.print" lang={lang} />
        </BigButton>
        <BigButton onClick={k.newTicket} tone="secondary">
          <Bi k="ui.newTicket" lang={lang} />
        </BigButton>
      </div>
      <Card className="no-print">
        <div className="text-lg text-slate-500 mb-1">{t("helpPrompt", lang)}</div>
        {helpAnswer && <div className="text-2xl font-bold text-rail-900">{helpAnswer}</div>}
      </Card>
    </div>
  );
}
