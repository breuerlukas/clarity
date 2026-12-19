import { useTranslation } from "react-i18next";
import { ListPanelSkeleton } from "@/components/skeletons";
import { useCategoryLook } from "@/hooks/use-categories";
import type { Category, Transaction } from "@/lib/api";
import { formatMoney, formatPercent } from "@/lib/format";
import { summarizeMonth } from "@/lib/overview";
import { periodLabel, type Period } from "@/lib/period";
import i18n from "@/locales/i18n";
import { cn } from "@/lib/utils";

/** "Dezember" for a month, otherwise how the picker names the period. */
function periodName(period: Period, kindName: string) {
  if (period.kind === "month") {
    const [year, month] = period.key.split("-").map(Number);
    return new Intl.DateTimeFormat(i18n.resolvedLanguage, { month: "long" }).format(new Date(year, month - 1, 1));
  }
  return ["rolling", "all"].includes(period.kind) ? kindName : periodLabel(period);
}

/** The colours of the ranks, largest first; everything further down is gray. */
const RANK_COLORS = ["--series-1", "--series-2", "--series-3", "--series-4", "--category-red", "--series-5", "--category-teal"];

/** A category's own colour, or the one of its rank while it has none. */
const colorOf = (color: string, rank: number) => `var(${color === "gray" ? (RANK_COLORS[rank] ?? "--series-rest") : `--category-${color}`})`;

/**
 * Beside the list: what went out in the period as one number, the money
 * in beneath it, and the categories with their share, amount and a thin
 * bar measured against the largest. Each category filters the list (a
 * second click clears the filter).
 */
export function PeriodSummary({
  transactions,
  period,
  category,
  onCategoryChange,
}: {
  transactions?: Transaction[];
  period: Period;
  category: Category | null;
  onCategoryChange: (category: Category | null) => void;
}) {
  const { t } = useTranslation();
  const look = useCategoryLook();
  if (!transactions) {
    return <ListPanelSkeleton rows={6} />;
  }
  const summary = summarizeMonth(transactions);
  const largest = Math.max(...summary.categories.map((entry) => entry.amount), 0);
  const name = periodName(period, t(`period.${period.kind}`));
  return (
    <section className="flex flex-col gap-4 rounded-[22px] border bg-card px-[22px] py-5">
      <div className="grid gap-2">
        <h2 className="text-sm font-bold text-muted-foreground">
          {t(period.kind === "month" ? "transactions.spending_month" : "transactions.spending_period", { period: name })}
        </h2>
        <span className="figures text-4xl leading-none font-extrabold tracking-[-0.04em]">{formatMoney(summary.spending)}</span>
        <span className="figures text-[13px] font-bold text-muted-foreground">
          <span className="text-positive">{formatMoney(summary.income, "EUR", { signed: true })}</span> {t("transactions.income_label")}
        </span>
      </div>
      {summary.categories.length > 0 && (
        <ul className="grid border-t border-divider pt-2.5">
          {summary.categories.map((entry, rank) => {
            const { label, color } = look(entry.category);
            const tone = colorOf(color, rank);
            return (
              <li key={entry.category}>
                <button
                  type="button"
                  aria-pressed={category === entry.category}
                  onClick={() => onCategoryChange(category === entry.category ? null : entry.category)}
                  className={cn("-mx-2 grid w-[calc(100%+1rem)] gap-1.5 rounded-[10px] px-2 py-1.5 text-left hover:bg-raised", category === entry.category && "bg-raised-strong hover:bg-raised-strong")}
                >
                  <span className="flex items-baseline justify-between gap-3 text-[13px] font-bold">
                    <span className="flex min-w-0 items-center gap-2">
                      <span className="size-2 shrink-0 rounded-[2px]" style={{ backgroundColor: tone }} aria-hidden="true" />
                      <span className="truncate">{label}</span>
                      <span className="figures shrink-0 font-semibold text-faint">{formatPercent(summary.spending > 0 ? entry.amount / summary.spending : 0)}</span>
                    </span>
                    <span className="figures shrink-0">{formatMoney(entry.amount)}</span>
                  </span>
                  <span className="block h-1 rounded-full bg-track">
                    <span className="block h-1 rounded-full" style={{ width: `${largest > 0 ? (entry.amount / largest) * 100 : 0}%`, backgroundColor: tone }} />
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}