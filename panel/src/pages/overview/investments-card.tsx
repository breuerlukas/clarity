import { useTranslation } from "react-i18next";
import { Panel } from "@/components/panel";
import type { InvestmentPosition } from "@/lib/api";
import { formatMoney } from "@/lib/format";
import { depotPerformance } from "@/lib/investments";
import { GainText } from "@/pages/investments/gain-text";

/** The depot on the overview, apart from the money until payday. */
export function InvestmentsCard({ positions, viewAll }: { positions: InvestmentPosition[]; viewAll: string }) {
  const { t } = useTranslation();
  const depot = depotPerformance(positions);
  return (
    <Panel title={t("investments.title")} viewAll={viewAll}>
      <div className="grid gap-1">
        <span className="figures text-3xl font-extrabold tracking-tight">{formatMoney(depot.value)}</span>
        <GainText performance={depot} className="text-sm font-semibold" />
      </div>
    </Panel>
  );
}