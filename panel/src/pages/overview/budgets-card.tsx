import { useTranslation } from "react-i18next";
import { Panel } from "@/components/panel";
import { CategoryIcon } from "@/components/category-icon";
import { useCategoryLook } from "@/hooks/use-categories";
import { useOpenSettings } from "@/layouts/settings/settings-dialog-context";
import type { BudgetUsage } from "@/lib/budget";
import { formatMoney } from "@/lib/format";
import { cn } from "@/lib/utils";

/**
 * Spent against the limit of every budgeted category in this pay cycle, as
 * a ring around the category's icon: a different shape from the one bar of
 * the spending room above, so that bar stays the thing to read first. What
 * is left leads; rings turn amber close to the limit and red beyond it.
 */
export function BudgetsCard({ usage }: { usage: BudgetUsage[] }) {
  const { t } = useTranslation();
  const look = useCategoryLook();
  const openSettings = useOpenSettings();
  return (
    <Panel
      title={t("budgets.title")}
      aside={
        <button
          type="button"
          onClick={() => openSettings("categories")}
          className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
        >
          {t("budgets.manage")}
        </button>
      }
    >
      <ul className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
        {usage.map((budget) => (
          <li key={budget.category} className="flex items-center gap-3">
            <BudgetRing usage={budget} />
            <span className="grid min-w-0 gap-0.5">
              <span className="truncate text-sm text-muted-foreground">{look(budget.category).label}</span>
              <span className={cn("figures font-bold", budget.state === "over" && "text-negative")}>
                {budget.state === "over"
                  ? t("budgets.over", { amount: formatMoney(budget.spent - budget.limit) })
                  : t("budgets.left", { amount: formatMoney(budget.limit - budget.spent) })}
              </span>
              <span className="figures text-xs text-muted-foreground">
                {t("budgets.of_limit", { spent: formatMoney(budget.spent), limit: formatMoney(budget.limit) })}
              </span>
            </span>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

const RING_RADIUS = 20;
const RING_LENGTH = 2 * Math.PI * RING_RADIUS;

function BudgetRing({ usage }: { usage: BudgetUsage }) {
  const filled = Math.min(1, usage.share) * RING_LENGTH;
  return (
    <span className="relative grid size-12 shrink-0 place-items-center" aria-hidden="true">
      <svg viewBox="0 0 48 48" className="absolute inset-0 -rotate-90">
        <circle cx="24" cy="24" r={RING_RADIUS} fill="none" strokeWidth="4" className="stroke-raised-strong" />
        <circle
          cx="24"
          cy="24"
          r={RING_RADIUS}
          fill="none"
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray={`${filled} ${RING_LENGTH}`}
          className={cn(
            "stroke-primary transition-[stroke-dasharray] duration-500 motion-reduce:transition-none",
            usage.state === "close" && "stroke-warning",
            usage.state === "over" && "stroke-negative",
          )}
        />
      </svg>
      <CategoryIcon category={usage.category} className="size-8 ring-0" />
    </span>
  );
}