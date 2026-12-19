import { useTranslation } from "react-i18next";
import { Panel } from "@/components/panel";
import { BalanceChart } from "@/components/charts/balance-chart";
import { CashflowChart, CashflowLegend } from "@/components/charts/cashflow-chart";
import type { Connection, RecurringPayment, Transaction } from "@/lib/api";
import type { MonthKey } from "@/lib/dates";
import { total } from "@/lib/overview";
import { balanceHistory, monthlyStatistics } from "@/lib/statistics";
import { BudgetsCard } from "@/pages/statistics/budgets-card";
import { KeyFigures } from "@/pages/statistics/key-figures";

/**
 * The key figures, then money in and out per month next to the balance
 * over the period, as two cards of the same height, and beneath them the
 * budgets of the running pay cycle.
 */
export function OverviewTab({
  transactions,
  untilToday,
  months,
  connections,
  payments,
  from,
  to,
}: {
  transactions: Transaction[];
  untilToday: Transaction[];
  months: MonthKey[];
  connections?: Connection[];
  payments?: RecurringPayment[];
  from: string;
  to: string;
}) {
  const { t } = useTranslation();
  const statistics = monthlyStatistics(transactions, months);
  const balance = total(
    (connections ?? []).flatMap((connection) => connection.accounts.map((account) => account.balance ?? 0)),
  );
  const curve = balanceHistory(untilToday, balance).filter(
    (point) => point.date >= from && point.date <= to,
  );
  return (
    <div className="flex flex-col gap-4">
      <KeyFigures statistics={statistics} payments={payments} />
      <div className="flex flex-wrap gap-4">
        <Panel title={t("statistics.cashflow")} aside={<CashflowLegend />} className="flex-[1_1_480px] gap-1.5">
          <CashflowChart statistics={statistics} />
        </Panel>
        <Panel title={t("statistics.balance")} aside={t("statistics.all_accounts")} className="flex-[1_1_400px] gap-1.5">
          {curve.length > 1 ? (
            <div className="mt-auto pt-2">
              <BalanceChart data={curve} height={212} grid label={t("statistics.balance")} />
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">{t("statistics.not_enough")}</p>
          )}
        </Panel>
      </div>
      <BudgetsCard />
    </div>
  );
}