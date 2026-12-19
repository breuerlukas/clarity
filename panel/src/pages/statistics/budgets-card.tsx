import { useTranslation } from "react-i18next";
import { Pencil } from "lucide-react";
import { ProgressBar } from "@/components/panel";
import { Button } from "@/components/ui/button";
import { useBudgets, useCategoryLook } from "@/hooks/use-categories";
import { useHistory } from "@/hooks/use-finances";
import { useSpendingRoom } from "@/hooks/use-spending-room";
import { useOpenSettings } from "@/layouts/settings/settings-dialog-context";
import { budgetUsage } from "@/lib/budget";
import { formatMoney } from "@/lib/format";
import { cn } from "@/lib/utils";

const STATE_COLOR = {
  fine: "var(--brand)",
  close: "var(--warning)",
  over: "var(--negative)",
};

/**
 * Spent against the limit of every budgeted category in this pay cycle,
 * two to a row, each as a thin bar with a tick where today lies in the
 * cycle: a bar left of the tick is on track. What is left leads, with what
 * that allows per day; bars turn orange close to the limit and fill red
 * beyond it. Without budgets there is no card.
 */
export function BudgetsCard() {
  const { t } = useTranslation();
  const look = useCategoryLook();
  const openSettings = useOpenSettings();
  const { room } = useSpendingRoom();
  const budgets = useBudgets();
  const history = useHistory();
  if (!room || !history.data || !budgets.data?.length) {
    return null;
  }
  const { progress, daysLeft } = room;
  const usage = budgetUsage(budgets.data, history.data, room.cycleStart);
  return (
    <section className="flex min-w-0 flex-col gap-4 rounded-[22px] border bg-card px-[22px] py-5">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="flex items-center gap-1 text-[15px] font-bold">
          {t("budgets.title")}
          <Button
            variant="ghost"
            size="icon"
            className="size-6 rounded-md text-muted-foreground"
            onClick={() => openSettings("categories")}
            aria-label={t("budgets.manage")}
          >
            <Pencil className="size-3" />
          </Button>
        </h2>
        <span className="flex items-center gap-1.5 text-[11px] text-faint">
          <span className="h-2.5 w-0.5 bg-foreground" aria-hidden="true" />
          {t("room.today_marker")}
        </span>
      </div>
      <div className="grid gap-x-10 gap-y-4 md:grid-cols-2">
        {usage.map((budget) => {
          const left = budget.limit - budget.spent;
          return (
            <div key={budget.category} className="grid gap-1.5">
              <div className="flex justify-between gap-3 text-[13px] font-bold">
                <span className="truncate">{look(budget.category).label}</span>
                <span
                  className={cn(
                    "figures shrink-0",
                    budget.state === "over" && "text-negative",
                    budget.state === "close" && "text-warning",
                  )}
                >
                  {budget.state === "over"
                    ? t("budgets.over", {
                        amount: formatMoney(-left, "EUR", { whole: true }),
                      })
                    : t("budgets.left", {
                        amount: formatMoney(left, "EUR", { whole: true }),
                      })}
                  {budget.state !== "over" &&
                    daysLeft > 0 &&
                    left / daysLeft >= 1 && (
                      <span className="font-semibold text-muted-foreground">
                        {" "}
                        ·{" "}
                        {t("budgets.per_day", {
                          amount: formatMoney(left / daysLeft, "EUR", {
                            whole: true,
                          }),
                        })}
                      </span>
                    )}
                </span>
              </div>
              <ProgressBar
                share={budget.share}
                marker={progress}
                color={STATE_COLOR[budget.state]}
                full={budget.state === "over"}
              />
            </div>
          );
        })}
      </div>
    </section>
  );
}
