import { useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { ChartTooltip } from "@/components/charts/chart-tooltip";
import { barHeight, labelStep } from "@/lib/bar-chart";
import { currentMonth } from "@/lib/dates";
import { formatMoney, formatMonth, formatMonthShort, formatPercent } from "@/lib/format";
import type { MonthStatistic } from "@/lib/statistics";
import { cn } from "@/lib/utils";

const BAR_AREA = 170;
/** Up to this many months every column has room for its name and surplus. */
const FITTING = 14;
/** Between two columns (`gap-1`), and from a column to the box beside it. */
const GAP = 4;
const TIP_OFFSET = 8;

/**
 * Money in and money out as a pair of thin bars per month, green and blue,
 * each fading towards its foot, with the month's surplus as a small signed
 * number beneath. The running month is paler and has no surplus yet. The
 * exact figures show in one box beside the month under the pointer, which
 * is lit: the box glides from month to month instead of jumping, stands
 * on the side with more room, and fades in and out.
 */
export function CashflowChart({ statistics }: { statistics: MonthStatistic[] }) {
  const { t } = useTranslation();
  const [hovered, setHovered] = useState<number | null>(null);
  const [tip, setTip] = useState({ index: 0, gliding: false });
  const show = (index: number) => {
    setTip({ index, gliding: hovered !== null });
    setHovered(index);
  };
  const largest = Math.max(...statistics.flatMap((statistic) => [statistic.income, statistic.spending]), 0);
  const step = labelStep(statistics.length, FITTING);
  const running = currentMonth();
  const shown = statistics[Math.min(tip.index, statistics.length - 1)];
  const flipped = tip.index >= statistics.length / 2;
  return (
    <div role="img" aria-label={t("statistics.cashflow_label")} className="relative flex gap-1 pt-2" onPointerLeave={() => setHovered(null)}>
      {statistics.map((statistic, index) => (
        <div
          key={statistic.month}
          tabIndex={0}
          onPointerEnter={() => show(index)}
          onFocus={() => show(index)}
          onBlur={() => setHovered(null)}
          className={cn("flex min-w-0 flex-1 flex-col items-center gap-1.5 rounded-[8px] pb-1 outline-none transition-colors duration-200", hovered === index && "bg-raised")}
        >
          <div className={cn("flex w-full items-end justify-center gap-[3px]", statistic.month === running && "opacity-60")} style={{ height: BAR_AREA }}>
            <FadingBar color="var(--series-in)" height={barHeight(statistic.income, largest, BAR_AREA)} />
            <FadingBar color="var(--series-out)" height={barHeight(statistic.spending, largest, BAR_AREA)} />
          </div>
          <span className="text-[11px] leading-4 font-semibold whitespace-nowrap text-faint">{index % step === 0 ? formatMonthShort(statistic.month).replace(".", "") : "\u00a0"}</span>
          {step === 1 && (
            <span className={cn("figures text-[11px] leading-4 font-bold whitespace-nowrap", statistic.net >= 0 ? "text-positive" : "text-negative")}>
              {statistic.month === running ? "\u00a0" : formatMoney(statistic.net, "EUR", { signed: true, whole: true }).replace(/\s?€/, "")}
            </span>
          )}
        </div>
      ))}
      {shown && (
        <div
          className={cn(
            "pointer-events-none absolute top-2 z-20 duration-200 ease-out motion-reduce:transition-none",
            tip.gliding ? "transition-[left,transform,opacity]" : "transition-opacity",
            hovered === null ? "opacity-0" : "opacity-100",
          )}
          style={{
            left: `calc((100% + ${GAP}px) / ${statistics.length} * ${tip.index + (flipped ? 0 : 1)} ${flipped ? `- ${GAP + TIP_OFFSET}px` : `+ ${TIP_OFFSET - GAP}px`})`,
            transform: `translateX(${flipped ? "-100%" : "0"})`,
          }}
        >
          <ChartTooltip
            title={formatMonth(shown.month)}
            rows={[
              { label: t("statistics.money_in"), value: formatMoney(shown.income), swatch: "var(--series-in)" },
              { label: t("statistics.money_out"), value: formatMoney(shown.spending), swatch: "var(--series-out)" },
              { label: t("statistics.net"), value: formatMoney(shown.net, "EUR", { signed: true }), tone: shown.net >= 0 ? "positive" : "negative", divided: true },
              ...(shown.savingsRate !== null ? [{ label: t("statistics.savings_rate"), value: formatPercent(shown.savingsRate) }] : []),
            ]}
          />
        </div>
      )}
    </div>
  );
}

/** One bar: full colour on top, 35 % at its foot, rounded on top. */
function FadingBar({ color, height }: { color: string; height: number }) {
  return (
    <div
      className="w-[11px] max-w-[45%] rounded-t-[3px] rounded-b-[1px]"
      style={{ height, background: `linear-gradient(${color}, color-mix(in srgb, ${color} 35%, transparent))` }}
    />
  );
}

/**
 * The figures of one chart column, shown above it while it is hovered or
 * focused. The column carries the `group relative` classes.
 */
export function ColumnTip({ children }: { children: ReactNode }) {
  return (
    <div className="pointer-events-none absolute bottom-full left-1/2 z-20 mb-1 hidden -translate-x-1/2 group-hover:block group-focus-visible:block">
      {children}
    </div>
  );
}

/** What the two bar colours mean, for the heading of the card. */
export function CashflowLegend() {
  const { t } = useTranslation();
  return (
    <span className="flex gap-3.5 font-bold">
      <LegendEntry color="var(--series-in)">{t("statistics.money_in")}</LegendEntry>
      <LegendEntry color="var(--series-out)">{t("statistics.money_out")}</LegendEntry>
    </span>
  );
}

function LegendEntry({ color, children }: { color: string; children: ReactNode }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className="size-2 rounded-[2px]" style={{ backgroundColor: color }} aria-hidden="true" />
      {children}
    </span>
  );
}