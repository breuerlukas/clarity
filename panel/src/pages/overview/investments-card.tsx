import { Link } from "react-router";
import { useTranslation } from "react-i18next";
import { DepotChart } from "@/components/charts/depot-chart";
import { Chip } from "@/components/panel";
import type { InvestmentPosition, InvestmentPrice } from "@/lib/api";
import { isoDate } from "@/lib/dates";
import { formatMoney, formatPercent } from "@/lib/format";
import { depotHistory, depotPerformance, holdings, inRange } from "@/lib/investments";
import { cn } from "@/lib/utils";

const POSITIONS = 3;

/**
 * The depot on the overview, on a par with the money until payday: its
 * value, the gain, the course of the last year and how the largest
 * positions fare. Hovering the course shows the figures of that day, as on
 * the depot page.
 */
export function InvestmentsCard({ positions, prices, viewAll }: { positions: InvestmentPosition[]; prices: InvestmentPrice[]; viewAll: string }) {
  const { t } = useTranslation();
  const depot = depotPerformance(positions);
  const curve = inRange(depotHistory(positions, prices, isoDate(new Date())), "1y");
  return (
    <section className="flex min-w-0 flex-[1_1_440px] flex-col gap-3 rounded-[22px] border bg-card px-6 py-[22px]">
      <div className="flex items-baseline justify-between gap-3 text-sm font-bold">
        <h2 className="text-muted-foreground">{t("investments.title")}</h2>
        <Link to={viewAll} className="text-[13px] text-brand-text hover:underline">
          {t("investments.to_depot")}
        </Link>
      </div>
      <div className="flex flex-wrap items-baseline gap-x-3.5 gap-y-2">
        <span className="figures text-[52px] leading-none font-extrabold tracking-[-0.045em]">{formatMoney(depot.value)}</span>
        <Chip className={cn(depot.gain < 0 && "bg-negative/12 text-negative")}>
          {formatMoney(depot.gain, "EUR", { signed: true })} ({formatPercent(Math.abs(depot.share))})
        </Chip>
      </div>
      <div className="mt-auto">
        <DepotChart points={curve} height={84} />
      </div>
      <div className="flex gap-3 border-t border-divider pt-3">
        {holdings(positions).slice(0, POSITIONS).map(({ position, performance }) => (
          <div key={position.id} className="grid min-w-0 flex-1 gap-0.5">
            <span className="truncate text-xs font-semibold text-muted-foreground">{position.name}</span>
            <span className={cn("figures text-sm font-extrabold", performance.gain >= 0 ? "text-positive" : "text-negative")}>
              {formatPercent(performance.share).replace(/^(?=\d)/, "+")}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}