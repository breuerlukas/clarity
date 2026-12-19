import { useTranslation } from "react-i18next";
import { Panel } from "@/components/panel";
import { formatMoney } from "@/lib/format";
import { cn } from "@/lib/utils";

/**
 * Where most of the money went: each counterparty with its number of
 * payments and their average, a short bar measured against the largest,
 * and the sum.
 */
export function TopCounterparties({ counterparties }: { counterparties: { name: string; amount: number; count: number }[] }) {
  const { t } = useTranslation();
  const largest = counterparties[0]?.amount ?? 1;
  return (
    <Panel title={t("statistics.top_counterparties")} aside={t("statistics.by_sum")} className="gap-1.5">
      {counterparties.length === 0 && <p className="text-sm text-muted-foreground">{t("overview.categories_empty")}</p>}
      <ol>
        {counterparties.map((entry, index) => (
          <li key={entry.name} className={cn("flex h-14 items-center gap-4", index > 0 && "border-t border-divider")}>
            <span className="figures w-4 shrink-0 text-xs font-bold text-faint">{index + 1}</span>
            <span className="grid min-w-0 flex-1 gap-px">
              <span className="truncate text-sm font-bold">{entry.name}</span>
              <span className="figures truncate text-xs text-muted-foreground">
                {t("statistics.payments", { count: entry.count })}
                {entry.count > 1 && `, Ø ${formatMoney(entry.amount / entry.count)}`}
              </span>
            </span>
            <span className="hidden h-[5px] w-[120px] shrink-0 rounded-[3px] bg-track sm:block" aria-hidden="true">
              <span
                className="block h-full rounded-[3px]"
                style={{
                  width: `${Math.max((entry.amount / largest) * 100, 6)}%`,
                  background: "linear-gradient(90deg, color-mix(in srgb, var(--series-out) 50%, transparent), var(--series-out))",
                }}
              />
            </span>
            <span className="figures w-[104px] shrink-0 text-right text-sm font-extrabold">{formatMoney(entry.amount)}</span>
          </li>
        ))}
      </ol>
    </Panel>
  );
}