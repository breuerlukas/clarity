import { useId } from "react";
import { useTranslation } from "react-i18next";
import { Skeleton } from "@/components/ui/skeleton";
import type { Transaction } from "@/lib/api";
import { linePath } from "@/lib/chart-path";
import { shiftMonth } from "@/lib/dates";
import { formatDayOfMonth, formatMoney, formatMonthName } from "@/lib/format";
import { monthPace } from "@/lib/month-pace";
import { cn } from "@/lib/utils";

const WIDTH = 600;
const HEIGHT = 124;
/** Room above the highest point, so the stroke and the dot are not clipped. */
const HEADROOM = 10;
const AXIS_DAYS = [1, 8, 15, 22];

/**
 * Whether money leaves faster or slower than last month: what was spent
 * this month so far as one number, the difference to the month before on
 * the same day, and both months as lines that climb day by day on one
 * scale. The running month is the blue of spending and ends in a dot at
 * today; the month before runs dashed behind it to its end.
 */
export function MonthPaceCard({ transactions, today }: { transactions?: Transaction[]; today: string }) {
  const { t } = useTranslation();
  const gradient = useId();
  const month = today.slice(0, 7);
  const before = shiftMonth(month, -1);
  const pace = monthPace(transactions ?? [], today);
  const spent = pace.current.at(-1) ?? 0;
  const difference = spent - pace.previousByNow;
  const compared = (pace.previous.at(-1) ?? 0) > 0;
  const top = Math.max(spent, pace.previous.at(-1) ?? 0, 1);
  const point = (value: number, day: number): [number, number] => [
    Math.round((day / pace.days) * WIDTH * 100) / 100,
    Math.round((HEADROOM + (1 - value / top) * (HEIGHT - HEADROOM - 1)) * 100) / 100,
  ];
  const current = pace.current.map(point);
  const [nowX, nowY] = current.at(-1)!;
  return (
    <section className="flex min-w-0 flex-[1_1_360px] flex-col gap-3 rounded-[22px] border bg-card px-[22px] py-5">
      <div className="flex flex-wrap items-end justify-between gap-x-3 gap-y-1">
        <div className="grid gap-1">
          <h2 className="text-[15px] font-bold text-muted-foreground">{t("overview.spent_in", { month: formatMonthName(month) })}</h2>
          <span className="figures text-[26px] leading-none font-extrabold tracking-[-0.03em]">{formatMoney(spent)}</span>
        </div>
        {compared && (
          <span className={cn("figures text-[13px] font-extrabold", difference <= 0 ? "text-positive" : "text-warning")}>
            {t(difference <= 0 ? "overview.pace_less" : "overview.pace_more", {
              amount: formatMoney(Math.abs(difference), "EUR", { whole: true }),
              day: formatDayOfMonth(before, pace.current.length - 1),
            })}
          </span>
        )}
      </div>
      {transactions ? (
        <div className="grid gap-1.5">
          <div className="relative h-[124px]">
            <svg role="img" aria-label={t("overview.pace_label")} viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="none" className="size-full overflow-visible">
              <defs>
                <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="var(--series-out)" stopOpacity="0.32" />
                  <stop offset="1" stopColor="var(--series-out)" stopOpacity="0" />
                </linearGradient>
              </defs>
              <path d={`M0,${HEIGHT - 0.5} L${WIDTH},${HEIGHT - 0.5}`} className="stroke-divider" strokeWidth="1" vectorEffect="non-scaling-stroke" />
              {compared && (
                <path d={linePath(pace.previous.map(point))} fill="none" className="stroke-faint" strokeWidth="1.5" strokeDasharray="5 5" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
              )}
              <path d={`${linePath(current)} L${nowX},${HEIGHT} L0,${HEIGHT} Z`} fill={`url(#${gradient})`} />
              <path d={linePath(current)} fill="none" stroke="var(--series-out)" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
            </svg>
            <span
              className="absolute size-2.5 -translate-1/2 rounded-full bg-series-out ring-[3px] ring-card"
              style={{ left: `${(nowX / WIDTH) * 100}%`, top: `${(nowY / HEIGHT) * 100}%` }}
              aria-hidden="true"
            />
          </div>
          <div className="relative h-4 text-[11px] leading-4 font-semibold text-faint" aria-hidden="true">
            {AXIS_DAYS.map((day) => (
              <span key={day} className={cn("absolute", day > 1 && "-translate-x-1/2")} style={{ left: `${(day / pace.days) * 100}%` }}>
                {day}.
              </span>
            ))}
            <span className="absolute right-0">{pace.days}.</span>
          </div>
        </div>
      ) : (
        <Skeleton className="h-[146px] rounded-[14px]" aria-busy="true" />
      )}
      <div className="mt-auto flex flex-wrap items-center gap-x-5 gap-y-1 border-t border-divider pt-3 text-[13px] font-semibold text-muted-foreground">
        <span className="flex items-center gap-2">
          <span className="h-[3px] w-3.5 rounded-full bg-series-out" aria-hidden="true" />
          {formatMonthName(month)}
        </span>
        {compared && (
          <>
            <span className="flex items-center gap-2">
              <span className="w-3.5 border-t-2 border-dashed border-faint" aria-hidden="true" />
              {formatMonthName(before)}
            </span>
            <span className="ml-auto">
              {t("overview.month_total", { month: formatMonthName(before) })}{" "}
              <span className="figures font-extrabold text-foreground">{formatMoney(pace.previous.at(-1) ?? 0)}</span>
            </span>
          </>
        )}
      </div>
    </section>
  );
}