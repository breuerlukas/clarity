import { useTranslation } from "react-i18next";
import { Panel } from "@/components/panel";
import { formatMoney, formatPercent } from "@/lib/format";
import type { Holding } from "@/lib/investments";
import { cn } from "@/lib/utils";

/**
 * Which positions carry the depot: each one's gain in percent as a bar that
 * grows right from the middle line when up and left when down, scaled to the
 * largest move. Best first.
 */
export function PerformancePanel({ holdings }: { holdings: Holding[] }) {
  const { t } = useTranslation();
  const ranked = [...holdings].sort((first, second) => second.performance.share - first.performance.share);
  const largest = Math.max(0.01, ...ranked.map((holding) => Math.abs(holding.performance.share)));
  return (
    <Panel title={t("investments.performance")}>
      <ul className="grid gap-4">
        {ranked.map((holding) => {
          const { share, gain } = holding.performance;
          const width = `${(Math.abs(share) / largest) * 50}%`;
          return (
            <li key={holding.position.id} className="grid gap-1.5">
              <span className="flex items-baseline justify-between gap-3 text-sm">
                <span className="truncate">{holding.position.name}</span>
                <span className={cn("figures shrink-0 font-semibold", share > 0 ? "text-positive" : share < 0 && "text-warning")}>
                  {share > 0 ? "+" : ""}
                  {formatPercent(share)}
                  <span className="ml-2 font-normal text-muted-foreground">{formatMoney(gain, "EUR", { signed: true })}</span>
                </span>
              </span>
              <span className="relative block h-2 rounded-full bg-raised">
                <span aria-hidden="true" className="absolute inset-y-[-3px] left-1/2 w-px bg-divider" />
                <span
                  className={cn("absolute inset-y-0 rounded-full", share >= 0 ? "left-1/2 bg-brand" : "right-1/2 bg-warning")}
                  style={{ width }}
                />
              </span>
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}
