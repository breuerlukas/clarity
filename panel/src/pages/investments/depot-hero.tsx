import { useState } from "react";
import { useTranslation } from "react-i18next";
import { DepotChart } from "@/components/charts/depot-chart";
import { Panel } from "@/components/panel";
import { Segmented } from "@/components/segmented";
import type { InvestmentPosition, InvestmentPrice } from "@/lib/api";
import { formatMoney } from "@/lib/format";
import { depotHistory, depotPerformance, inRange, type DepotRange } from "@/lib/investments";
import { GainText } from "@/pages/investments/gain-text";

/**
 * The one big thing on the page: the depot's value, its gain, and the curve
 * of both over the chosen range.
 */
export function DepotHero({
  positions,
  prices,
  today,
}: {
  positions: InvestmentPosition[];
  prices: InvestmentPrice[];
  today: string;
}) {
  const { t } = useTranslation();
  const [range, setRange] = useState<DepotRange>("1y");
  const depot = depotPerformance(positions);
  const points = inRange(depotHistory(positions, prices, today), range);
  return (
    <Panel>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="grid gap-1">
          <span className="text-sm text-muted-foreground">{t("investments.value")}</span>
          <span className="figures text-[clamp(2.25rem,6vw,3.5rem)] leading-none font-extrabold tracking-[-0.03em]">
            {formatMoney(depot.value)}
          </span>
          <span className="flex flex-wrap items-baseline gap-x-3 gap-y-1 pt-1">
            <GainText performance={depot} className="text-base font-semibold" />
            <span className="text-sm text-muted-foreground">
              {t("investments.invested", { amount: formatMoney(depot.cost) })}
            </span>
          </span>
        </div>
        <Segmented<DepotRange>
          label={t("investments.range")}
          value={range}
          options={[
            { value: "3m", label: t("investments.range_3m") },
            { value: "1y", label: t("investments.range_1y") },
            { value: "max", label: t("investments.range_max") },
          ]}
          onChange={setRange}
        />
      </div>
      {points.length > 1 ? (
        <DepotChart points={points} height={300} />
      ) : (
        <p className="text-muted-foreground">{t("investments.history_empty")}</p>
      )}
    </Panel>
  );
}
