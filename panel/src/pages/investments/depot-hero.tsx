import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { DepotChart } from "@/components/charts/depot-chart";
import { Chip } from "@/components/panel";
import { Segmented } from "@/components/segmented";
import type { InvestmentPosition, InvestmentPrice } from "@/lib/api";
import { formatDate, formatDay, formatMoney, formatMonthShort, formatPercent } from "@/lib/format";
import { useDepotRange, useIntraday } from "@/hooks/use-investments";
import { depotChange, depotHistory, depotPerformance, inRange, intradayHistory, type DepotChange, type DepotPoint, type DepotRange } from "@/lib/investments";
import { cn } from "@/lib/utils";

const monthAndYear = (date: string) => `${formatMonthShort(date.slice(0, 7)).replace(".", "")} ${date.slice(0, 4)}`;

/** One day reads as that day; long ranges as months, the others as dates. */
function spanText(points: DepotPoint[], range: DepotRange, between: (from: string, to: string) => string): string {
  const from = points[0].date;
  const to = points.at(-1)!.date;
  if (range === "1d") {
    return formatDay(to.slice(0, 10));
  }
  return range === "1y" || range === "max" ? between(monthAndYear(from), monthAndYear(to)) : between(formatDate(from), formatDate(to));
}

/**
 * The one big thing on the page: the depot's value with its gain as a
 * chip, and the curve of the value over the chosen range across the full
 * width, with the money put in as a dashed line. The legend beneath names
 * both and the time the curve spans; under it the figures the curve does
 * not spell out: what was paid in, the gain since then, and how the depot
 * moved today and over the chosen range.
 */
export function DepotHero({
  positions,
  prices,
  today,
  title,
}: {
  /** Above the value; the depot's total by default. */
  title?: string;
  positions: InvestmentPosition[];
  prices: InvestmentPrice[];
  today: string;
}) {
  const { t } = useTranslation();
  const [range, setRange] = useDepotRange();
  const depot = depotPerformance(positions);
  const intraday = useIntraday(range === "1d");
  const history = depotHistory(positions, prices, today);
  const points = range === "1d" ? intradayHistory(positions, intraday.data?.series ?? []) : inRange(history, range);
  const scale = range === "1d" ? "hour" : range === "1w" ? "weekday" : "date";
  const losing = depot.gain < 0;
  return (
    <section className="flex min-w-0 flex-col gap-4 rounded-[22px] border bg-card px-6 py-[22px]">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="grid gap-2.5">
          <h2 className="text-sm font-bold text-muted-foreground">{title ?? t("investments.value")}</h2>
          <div className="flex flex-wrap items-baseline gap-x-3.5 gap-y-2">
            <span className="figures text-[52px] leading-none font-extrabold tracking-[-0.045em]">{formatMoney(depot.value)}</span>
            <Chip className={cn(losing && "bg-negative/12 text-negative")}>
              {formatMoney(depot.gain, "EUR", { signed: true })} ({formatPercent(Math.abs(depot.share))})
              <span className="sr-only"> {t(losing ? "investments.down" : "investments.up")}</span>
            </Chip>
          </div>
        </div>
        <Segmented<DepotRange>
          label={t("investments.range")}
          value={range}
          options={[
            { value: "1d", label: t("investments.range_1d") },
            { value: "1w", label: t("investments.range_1w") },
            { value: "1m", label: t("investments.range_1m") },
            { value: "3m", label: t("investments.range_3m") },
            { value: "1y", label: t("investments.range_1y") },
            { value: "max", label: t("investments.range_max") },
          ]}
          onChange={setRange}
        />
      </div>
      {points.length > 1 ? (
        <>
          <DepotChart points={points} height={220} scale={scale} />
          <div className="flex flex-wrap justify-between gap-x-4 gap-y-2 text-xs text-faint">
            <span className="flex flex-wrap gap-x-4 gap-y-1 font-bold text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <span className={cn("h-[3px] w-3.5 rounded-sm", points.at(-1)!.value < points.at(-1)!.invested ? "bg-negative" : "bg-brand")} aria-hidden="true" />
                {t("investments.legend_value")}
              </span>
              {scale === "date" && (
                <span className="figures flex items-center gap-1.5">
                  <span className="w-3.5 border-t-2 border-dashed border-faint" aria-hidden="true" />
                  {t("investments.invested_label")}
                </span>
              )}
            </span>
            <span className="figures">{spanText(points, range, (from, to) => t("investments.span", { from, to }))}</span>
          </div>
        </>
      ) : (
        <p className="text-sm text-muted-foreground">
          {range === "1d" && intraday.isPending ? t("common.loading") : t(range === "1d" ? "investments.intraday_empty" : "investments.history_empty")}
        </p>
      )}
      <dl className="grid grid-cols-2 gap-x-4 gap-y-3 border-t border-divider pt-4 sm:grid-cols-4">
        <Figure label={t("investments.invested_label")}>{formatMoney(depot.cost)}</Figure>
        <Figure label={t("investments.gain")} change={{ amount: depot.gain, share: depot.share }} />
        <Figure label={t("investments.today")} change={depotChange(history.slice(-2))} />
        <Figure label={`${t("investments.range")} ${t(`investments.range_${range}`)}`} change={depotChange(points)} />
      </dl>
    </section>
  );
}

/** A label over its figure; a change is green or red with its share. */
function Figure({ label, change, children }: { label: string; change?: DepotChange; children?: ReactNode }) {
  return (
    <div className="grid min-w-0 gap-1">
      <dt className="truncate text-xs text-muted-foreground">{label}</dt>
      <dd className={cn("figures truncate text-sm font-extrabold", change && (change.amount < 0 ? "text-negative" : "text-positive"))}>
        {change ? `${formatMoney(change.amount, "EUR", { signed: true })} (${formatPercent(change.share)})` : children}
      </dd>
    </div>
  );
}