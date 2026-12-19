import { useTranslation } from "react-i18next";
import { Pencil } from "lucide-react";
import { ProgressBar } from "@/components/panel";
import { Button } from "@/components/ui/button";
import type { Account, SavingsGoal } from "@/lib/api";
import { isoDate } from "@/lib/dates";
import { formatDate, formatMoney, formatPercent } from "@/lib/format";
import { goalProgress } from "@/lib/goals";

/**
 * One goal, all of them equal: the name and its target date, what is
 * saved of the target with the share, a bar, and one short note on what
 * is still needed. A goal fed by an account follows its balance and has a
 * blue bar, so only one saved by hand offers to set money aside.
 */
export function GoalCard({
  goal,
  accounts,
  onEdit,
  onDeposit,
}: {
  goal: SavingsGoal;
  accounts: Account[];
  onEdit: () => void;
  onDeposit: () => void;
}) {
  const { t } = useTranslation();
  const progress = goalProgress(goal, accounts, isoDate(new Date()));
  const account = accounts.find((entry) => entry.id === goal.account);
  return (
    <section className="flex min-w-0 flex-[1_1_300px] flex-col gap-3.5 rounded-[22px] border bg-card px-[22px] py-5">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="flex min-w-0 items-center gap-1 text-[15px] font-bold">
          <span className="truncate">{goal.name}</span>
          <Button variant="ghost" size="icon" className="size-6 shrink-0 rounded-md text-muted-foreground" onClick={onEdit} aria-label={t("goals.edit")}>
            <Pencil className="size-3" />
          </Button>
        </h2>
        <span className="figures shrink-0 text-xs text-muted-foreground">
          {account ? t("goals.from_account", { account: account.name }) : goal.target_date ? t("goals.until", { date: formatDate(goal.target_date) }) : t("goals.no_date")}
        </span>
      </div>
      <div className="flex items-baseline justify-between gap-3">
        <span className="flex min-w-0 flex-wrap items-baseline gap-x-2">
          <span className="figures text-[26px] leading-none font-extrabold tracking-[-0.03em]">{formatMoney(progress.saved, "EUR", { whole: true })}</span>
          <span className="figures text-[13px] text-muted-foreground">{t("goals.of", { target: formatMoney(goal.target, "EUR", { whole: true }) })}</span>
        </span>
        <span className="figures text-[13px] font-extrabold">{formatPercent(progress.share)}</span>
      </div>
      <ProgressBar share={progress.share} color={account ? "var(--series-out)" : undefined} />
      <div className="mt-auto flex min-h-9 items-center justify-between gap-3">
        <span className="figures text-xs text-muted-foreground">
          {progress.left === 0
            ? t("goals.reached")
            : progress.perMonth !== null
              ? t("goals.per_month_short", { amount: formatMoney(progress.perMonth, "EUR", { whole: true }) })
              : t("goals.left", { amount: formatMoney(progress.left, "EUR", { whole: true }) })}
        </span>
        {account ? (
          <span className="text-xs font-bold text-muted-foreground">{t("goals.automatic")}</span>
        ) : (
          <Button variant="outline" size="sm" onClick={onDeposit}>
            {t("goals.deposit")}
          </Button>
        )}
      </div>
    </section>
  );
}