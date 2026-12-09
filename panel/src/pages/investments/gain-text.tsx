import { useTranslation } from "react-i18next";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { formatMoney, formatPercent } from "@/lib/format";
import type { Performance } from "@/lib/investments";
import { cn } from "@/lib/utils";

/** "+205,00 €" followed by a badge with the change in percent. */
export function GainText({ performance, className }: { performance: Performance; className?: string }) {
  const { t } = useTranslation();
  return (
    <span className={cn("inline-flex flex-wrap items-center gap-x-2 gap-y-1", className)}>
      <span className={cn("figures", performance.gain > 0 && "text-positive")}>
        {formatMoney(performance.gain, "EUR", { signed: true })}
      </span>
      <PercentBadge share={performance.share} />
      <span className="sr-only">{t(performance.gain >= 0 ? "investments.up" : "investments.down")}</span>
    </span>
  );
}

/**
 * A change in percent as a tinted pill: green with an arrow up when it
 * rose, orange with an arrow down when it fell, grey when flat.
 */
export function PercentBadge({ share, className }: { share: number; className?: string }) {
  const Arrow = share > 0 ? ArrowUpRight : ArrowDownRight;
  return (
    <span
      className={cn(
        "figures inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-xs leading-4 font-semibold",
        share > 0 ? "bg-positive/12 text-positive" : share < 0 ? "bg-warning/14 text-warning" : "bg-ground text-muted-foreground",
        className,
      )}
    >
      {share !== 0 && <Arrow className="size-3.5" aria-hidden="true" />}
      {formatPercent(Math.abs(share))}
    </span>
  );
}
