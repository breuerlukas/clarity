import { useTranslation } from "react-i18next";
import { Amount } from "@/components/amount";
import { Panel } from "@/components/panel";
import { useCategoryLook } from "@/hooks/use-categories";
import type { Category, Transaction } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";

/**
 * The biggest one-off payments on the same grid of rows as the card
 * beside it: rank, who and when, the category with its colour, the amount.
 */
export function LargestExpenses({ expenses, colorOf }: { expenses: Transaction[]; colorOf: (category: Category) => string }) {
  const { t } = useTranslation();
  const look = useCategoryLook();
  return (
    <Panel title={t("statistics.largest")} aside={t("statistics.largest_note")} className="gap-1.5">
      {expenses.length === 0 && <p className="text-sm text-muted-foreground">{t("overview.categories_empty")}</p>}
      <ol>
        {expenses.map((transaction, index) => (
          <li key={transaction.id} className={cn("flex h-14 items-center gap-4", index > 0 && "border-t border-divider")}>
            <span className="figures w-4 shrink-0 text-xs font-bold text-faint">{index + 1}</span>
            <span className="grid min-w-0 flex-1 gap-px">
              <span className="truncate text-sm font-bold">{transaction.counterparty || t("transactions.no_counterparty")}</span>
              <span className="figures truncate text-xs text-muted-foreground">{formatDate(transaction.date)}</span>
            </span>
            <span className="hidden max-w-[150px] shrink-0 items-center gap-1.5 text-xs font-bold text-muted-foreground sm:flex">
              <span className="size-2 shrink-0 rounded-[2px]" style={{ backgroundColor: colorOf(transaction.category) }} aria-hidden="true" />
              <span className="truncate">{look(transaction.category).label}</span>
            </span>
            <Amount value={transaction.amount} currency={transaction.currency} className="w-[104px] shrink-0 text-right text-sm font-extrabold" />
          </li>
        ))}
      </ol>
    </Panel>
  );
}