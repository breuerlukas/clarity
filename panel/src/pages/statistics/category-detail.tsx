import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { ChartTooltip } from "@/components/charts/chart-tooltip";
import { ColumnTip } from "@/components/charts/cashflow-chart";
import { labelStep } from "@/lib/bar-chart";
import type { MonthKey } from "@/lib/dates";
import { formatMoney, formatMonth, formatMonthShort, formatPercent } from "@/lib/format";
import type { CategoryRow } from "@/lib/statistics";
import { cn } from "@/lib/utils";

const FITTING = 18;
/** The tallest bar leaves this much of the height free above it. */
const TALLEST = 0.88;
/** The month's name under a bar with the gap above it, in px. */
const LABEL = 24;

/**
 * One category on its own: its sum with its share of all spending as a
 * chip, three figures between two lines, a bar per month in the
 * category's colour that takes whatever height is left, with a dashed
 * line at the average, and the places most of it went to.
 */
export function CategoryDetail({
  label,
  row,
  share,
  payments,
  color,
  months,
  merchants,
}: {
  label: string;
  row: CategoryRow;
  share: number;
  payments: number;
  color: string;
  months: MonthKey[];
  merchants: { name: string; amount: number; count: number }[];
}) {
  const { t } = useTranslation();
  const largest = Math.max(...row.amounts, 0);
  const step = labelStep(months.length, FITTING);
  const height = (amount: number) => (largest > 0 ? (amount / largest) * TALLEST : 0);
  return (
    <section className="flex min-w-0 flex-col gap-[18px] rounded-[22px] border bg-card px-6 py-[22px]">
      <div className="grid gap-2.5">
        <h2 className="flex items-center gap-2 text-sm font-bold text-muted-foreground">
          <span className="size-2 rounded-[2px]" style={{ backgroundColor: color }} aria-hidden="true" />
          {label}
        </h2>
        <div className="flex flex-wrap items-baseline gap-x-3.5 gap-y-2">
          <span className="figures text-[44px] leading-none font-extrabold tracking-[-0.045em]">{formatMoney(row.total)}</span>
          <span
            className="figures rounded-full px-[11px] py-1.5 text-[13px] leading-none font-extrabold whitespace-nowrap"
            style={{ color, backgroundColor: `color-mix(in srgb, ${color} 16%, transparent)` }}
          >
            {t("statistics.share_of_spending", { share: formatPercent(share) })}
          </span>
        </div>
      </div>
      <dl className="flex flex-wrap gap-x-10 gap-y-3 border-y border-divider py-3.5">
        <Figure label={t("statistics.average_month")}>{formatMoney(row.average)}</Figure>
        <Figure label={t("statistics.payments_label")}>{payments}</Figure>
        <Figure label={t("statistics.highest_month")}>{formatMoney(largest)}</Figure>
      </dl>
      <div role="img" aria-label={label} className="relative flex min-h-[220px] flex-1 gap-2">
        {largest > 0 && (
          <div
            className="absolute inset-x-0 border-t border-dashed border-line"
            style={{ bottom: `calc(${LABEL}px + (100% - ${LABEL}px) * ${height(row.average)})` }}
            aria-hidden="true"
          />
        )}
        {months.map((month, index) => (
          <div key={month} tabIndex={0} className="group relative flex min-w-0 flex-1 flex-col items-center gap-2 outline-none">
            <div className="flex min-h-0 w-full flex-1 items-end justify-center">
              <div
                className="w-full max-w-9 rounded-t-[6px] rounded-b-[2px]"
                style={{ height: `${height(row.amounts[index]) * 100}%`, minHeight: row.amounts[index] > 0 ? 2 : 0, background: `linear-gradient(${color}, color-mix(in srgb, ${color} 30%, transparent))` }}
              />
            </div>
            <span className="text-[11px] leading-4 font-semibold whitespace-nowrap text-faint">{index % step === 0 ? formatMonthShort(month).replace(".", "") : "\u00a0"}</span>
            <ColumnTip>
              <ChartTooltip title={formatMonth(month)} rows={[{ label, value: formatMoney(row.amounts[index]), swatch: color }]} />
            </ColumnTip>
          </div>
        ))}
      </div>
      <div className="grid gap-1">
        <h3 className="text-xs font-semibold text-muted-foreground">{t("statistics.tab_counterparties")}</h3>
        <ul>
          {merchants.map((merchant, index) => (
            <li key={merchant.name} className={cn("flex items-center gap-3 py-2", index > 0 && "border-t border-divider")}>
              <span className="grid min-w-0 flex-1 gap-px">
                <span className="truncate text-sm font-bold">{merchant.name}</span>
                <span className="figures text-xs text-muted-foreground">{t("statistics.payments", { count: merchant.count })}</span>
              </span>
              <span className="figures shrink-0 text-sm font-extrabold">{formatMoney(merchant.amount)}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function Figure({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid gap-[3px]">
      <dt className="text-xs font-semibold text-muted-foreground">{label}</dt>
      <dd className="figures text-[15px] font-extrabold">{children}</dd>
    </div>
  );
}