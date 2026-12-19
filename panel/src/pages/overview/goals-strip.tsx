import { Link } from "react-router";
import { useTranslation } from "react-i18next";
import { ProgressBar } from "@/components/panel";
import type { Account, SavingsGoal } from "@/lib/api";
import { formatMoney, formatPercent } from "@/lib/format";
import { goalProgress } from "@/lib/goals";

/**
 * The savings goals as small cards in one row: name, how far, a bar and
 * one line on what is still needed. A goal that follows an account has a
 * blue bar, the colour of savings.
 */
export function GoalsStrip({ goals, accounts, today, to }: { goals: SavingsGoal[]; accounts: Account[]; today: string; to: string }) {
  const { t } = useTranslation();
  return (
    <section className="flex flex-wrap gap-4" aria-label={t("goals.title")}>
      {goals.map((goal) => {
        const progress = goalProgress(goal, accounts, today);
        const figures = { saved: formatMoney(progress.saved, "EUR", { whole: true }).replace(/\s?€/, ""), target: formatMoney(goal.target, "EUR", { whole: true }) };
        return (
          <Link key={goal.id} to={to} className="flex min-w-0 flex-[1_1_220px] flex-col gap-2.5 rounded-[18px] border bg-card px-[18px] py-4 focus-visible:outline-2 focus-visible:outline-primary">
            <div className="flex justify-between gap-3 text-[13px] font-bold">
              <span className="truncate">{goal.name}</span>
              <span className="figures text-muted-foreground">{formatPercent(progress.share)}</span>
            </div>
            <ProgressBar share={progress.share} color={goal.account ? "var(--series-out)" : undefined} />
            <span className="figures truncate text-xs text-muted-foreground">
              {progress.perMonth !== null && progress.left > 0
                ? t("goals.summary_monthly", { ...figures, amount: formatMoney(progress.perMonth, "EUR", { whole: true }) })
                : progress.left > 0 && goal.target_date === null && !goal.account
                  ? t("goals.summary_no_date", figures)
                  : t("goals.summary_left", { ...figures, left: formatMoney(progress.left, "EUR", { whole: true }) })}
            </span>
          </Link>
        );
      })}
    </section>
  );
}