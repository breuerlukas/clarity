import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/notice";
import { GoalCardSkeleton } from "@/components/skeletons";
import { PageHeader, Panel, StatRow, StatTile } from "@/components/panel";
import { useConnections } from "@/hooks/use-finances";
import { useGoals } from "@/hooks/use-goals";
import type { SavingsGoal } from "@/lib/api";
import { isoDate } from "@/lib/dates";
import { formatMoney } from "@/lib/format";
import { goalProgress, setAsideForGoals } from "@/lib/goals";
import { total } from "@/lib/overview";
import { DepositDialog } from "@/pages/goals/deposit-dialog";
import { GoalCard } from "@/pages/goals/goal-card";
import { GoalDialog } from "@/pages/goals/goal-dialog";

/**
 * What the owner saves up for: on top what is saved of all targets, how
 * much of it still lies on everyday accounts and what the targets ask for
 * each month; then each goal with its progress. Money set aside by hand
 * comes off the spending room on the overview.
 */
export function GoalsPage() {
  const { t } = useTranslation();
  const goals = useGoals();
  const connections = useConnections();
  const accounts =
    connections.data?.flatMap((connection) =>
      connection.accounts.map((account) => ({ ...account, bank: connection.bank_name })),
    ) ?? [];
  const [editing, setEditing] = useState<{ goal: SavingsGoal | null } | null>(null);
  const [depositing, setDepositing] = useState<SavingsGoal | null>(null);
  const today = isoDate(new Date());
  const progress = (goals.data ?? []).map((goal) => goalProgress(goal, accounts, today));
  return (
    <div className="flex flex-col gap-4">
      <PageHeader title={t("goals.title")} flush>
        <Button onClick={() => setEditing({ goal: null })}>{t("goals.create")}</Button>
      </PageHeader>
      {goals.isError && <Notice>{t("common.error")}</Notice>}
      {goals.isPending && (
        <div className="flex flex-wrap gap-4 [&>*]:flex-[1_1_300px]">
          <GoalCardSkeleton />
          <GoalCardSkeleton />
        </div>
      )}
      {goals.data && goals.data.length > 0 && (
        <StatRow>
          <StatTile label={t("goals.saved")}>
            {t("goals.saved_of", {
              saved: formatMoney(total(progress.map((entry) => entry.saved)), "EUR", { whole: true }),
              target: formatMoney(total(goals.data.map((goal) => goal.target)), "EUR", { whole: true }),
            })}
          </StatTile>
          <StatTile label={t("goals.reserved")}>{formatMoney(setAsideForGoals(goals.data, accounts), "EUR", { whole: true })}</StatTile>
          <StatTile label={t("goals.monthly_needed")} className="text-positive">
            {formatMoney(total(progress.map((entry) => entry.perMonth ?? 0)), "EUR", { whole: true })}
          </StatTile>
        </StatRow>
      )}
      {goals.data?.length === 0 && (
        <Panel>
          <p className="text-muted-foreground">{t("goals.empty")}</p>
        </Panel>
      )}
      <div className="flex flex-wrap gap-4">
        {goals.data?.map((goal) => (
          <GoalCard
            key={goal.id}
            goal={goal}
            accounts={accounts}
            onEdit={() => setEditing({ goal })}
            onDeposit={() => setDepositing(goal)}
          />
        ))}
      </div>
      <GoalDialog
        open={editing !== null}
        goal={editing?.goal ?? null}
        accounts={accounts}
        onClose={() => setEditing(null)}
      />
      <DepositDialog goal={depositing} onClose={() => setDepositing(null)} />
    </div>
  );
}
