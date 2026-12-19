import { useTranslation } from "react-i18next";
import { Link, useLocation } from "react-router";
import { AreaLine } from "@/components/charts/area-line";
import type { InvestmentPrice } from "@/lib/api";
import { formatDate, formatMoney, formatPercent } from "@/lib/format";
import { useDepotRange, useIntraday } from "@/hooks/use-investments";
import { useSpacePath } from "@/hooks/use-space";
import { inRange, priceSeries, type Holding } from "@/lib/investments";
import { cn } from "@/lib/utils";

/**
 * One position as a card: its name with units and price, its weighting in
 * the depot as a chip, the price line over the range chosen for the depot
 * (green in profit, soft red in loss)
 * and its value next to the gain. The whole card opens the position's
 * own page with the same range; the date of its price shows on hover of
 * the detail line.
 */
export function PositionCard({
  holding,
  prices,
  color,
}: {
  holding: Holding;
  prices: InvestmentPrice[];
  /** The position's colour in the allocation bar. */
  color: string;
}) {
  const { t } = useTranslation();
  const path = useSpacePath();
  const { search } = useLocation();
  const [range] = useDepotRange();
  const intraday = useIntraday(range === "1d");
  const { position, performance, share } = holding;
  const winning = performance.gain >= 0;
  const course =
    range === "1d"
      ? (intraday.data?.series.find((entry) => entry.position === position.id)?.points ?? [])
      : inRange(priceSeries(position, prices), range);
  return (
    <Link
      to={{ pathname: path(`/investments/${position.id}`), search }}
      className="flex min-w-0 flex-[1_1_280px] flex-col gap-2.5 rounded-[22px] border bg-card px-5 py-[18px] text-left transition-colors hover:bg-raised focus-visible:outline-2 focus-visible:outline-primary"
    >
      <span className="flex items-start justify-between gap-2.5">
        <span className="grid min-w-0 gap-0.5">
          <b className="truncate text-sm font-bold">{position.name}</b>
          <span className="figures truncate text-xs text-muted-foreground" title={formatDate(position.price_date)}>
            {t("investments.card_detail", { quantity: position.quantity.toLocaleString(), price: formatMoney(position.price) })}
          </span>
        </span>
        <span className="figures rounded-full bg-icon-tile px-[9px] py-1 text-xs leading-4 font-extrabold whitespace-nowrap" style={{ color }}>
          {formatPercent(share)}
        </span>
      </span>
      <AreaLine values={course.map((point) => point.price)} color={winning ? "var(--brand)" : "var(--negative)"} label={position.name} className="mt-auto block h-14 w-full" />
      <span className="flex flex-wrap items-baseline justify-between gap-x-2">
        <span className="figures text-[22px] leading-tight font-extrabold tracking-[-0.03em]">{formatMoney(performance.value)}</span>
        <span className={cn("figures text-[13px] font-extrabold", winning ? "text-positive" : "text-negative")}>
          {formatMoney(performance.gain, "EUR", { signed: true })} ({formatPercent(performance.share)})
          <span className="sr-only"> {t(winning ? "investments.up" : "investments.down")}</span>
        </span>
      </span>
    </Link>
  );
}