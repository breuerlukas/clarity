import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Panel } from "@/components/panel";
import { useCategoryLook } from "@/hooks/use-categories";
import type { Category, Transaction } from "@/lib/api";
import type { MonthKey } from "@/lib/dates";
import { formatMoney, formatPercent } from "@/lib/format";
import { categoryMatrix, categoryParts, isCounted, topCounterparties } from "@/lib/statistics";
import { cn } from "@/lib/utils";
import { CategoryDetail } from "@/pages/statistics/category-detail";
import { RANKED_COLORS, rankColor } from "@/pages/statistics/category-colors";

const TOP = 3;

/**
 * Where the money went, as two cards of equal height: left the split as a
 * stacked bar over every category in one column of fixed columns, right
 * the selected category on its own. One category at a time instead of a
 * wall of numbers; a click on a row selects it.
 */
export function CategoriesTab({
  transactions,
  months,
}: {
  transactions: Transaction[];
  months: MonthKey[];
}) {
  const { t } = useTranslation();
  const look = useCategoryLook();
  const rows = categoryMatrix(transactions, months);
  const [chosen, setChosen] = useState<Category | null>(null);
  const selectedIndex = Math.max(0, rows.findIndex((row) => row.category === chosen));
  const selected = rows[selectedIndex];
  const spending = rows.reduce((sum, row) => sum + row.total, 0);
  if (!selected) {
    return <Panel><p className="text-sm text-muted-foreground">{t("overview.categories_empty")}</p></Panel>;
  }
  const rest = rows.slice(RANKED_COLORS).reduce((sum, row) => sum + row.total, 0);
  const parts = categoryParts(transactions).filter(
    (transaction) => transaction.category === selected.category && isCounted(transaction) && transaction.amount < 0,
  );
  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,4fr)]">
      <Panel title={t("statistics.categories")} aside={<span className="figures text-[13px] font-extrabold text-foreground">{formatMoney(spending, "EUR", { whole: true })}</span>} className="pb-3">
        <div className="flex h-2 shrink-0 gap-0.5 overflow-hidden rounded-[4px]" aria-hidden="true">
          {rows.slice(0, RANKED_COLORS).map((row, index) => (
            <div key={row.category} style={{ flex: row.total, backgroundColor: rankColor(index) }} />
          ))}
          {rest > 0 && <div className="opacity-50" style={{ flex: rest, backgroundColor: rankColor(RANKED_COLORS) }} />}
        </div>
        <ul className="-mx-3">
          {rows.map((row, index) => (
            <li key={row.category}>
              <button
                type="button"
                aria-pressed={index === selectedIndex}
                onClick={() => setChosen(row.category)}
                className={cn(
                  "relative flex h-10 w-full items-center gap-3 rounded-[12px] px-3 text-left",
                  index === selectedIndex
                    ? "bg-nav-active before:absolute before:inset-y-2.5 before:left-0 before:w-[3px] before:rounded-r-[3px] before:bg-brand"
                    : "hover:bg-raised",
                )}
              >
                <span className="size-2 shrink-0 rounded-[2px]" style={{ backgroundColor: rankColor(index) }} aria-hidden="true" />
                <span className="min-w-0 flex-1 truncate text-sm font-bold">{look(row.category).label}</span>
                <span className="figures w-14 shrink-0 text-right text-xs font-bold text-muted-foreground">{formatPercent(row.total / spending)}</span>
                <span className="figures w-[100px] shrink-0 text-right text-sm font-extrabold">{formatMoney(row.total)}</span>
              </button>
            </li>
          ))}
        </ul>
      </Panel>
      <CategoryDetail
        label={look(selected.category).label}
        row={selected}
        share={selected.total / spending}
        payments={parts.length}
        color={rankColor(selectedIndex)}
        months={months}
        merchants={topCounterparties(parts, TOP)}
      />
    </div>
  );
}