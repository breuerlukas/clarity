import { useTranslation } from "react-i18next";
import { StatRow, StatTile } from "@/components/panel";
import type { RecurringPayment, Transaction } from "@/lib/api";
import type { MonthKey } from "@/lib/dates";
import { formatMoney } from "@/lib/format";
import { categoryMatrix, largestExpenses, topCounterparties } from "@/lib/statistics";
import { rankColor } from "@/pages/statistics/category-colors";
import { LargestExpenses } from "@/pages/statistics/largest-expenses";
import { TopCounterparties } from "@/pages/statistics/top-counterparties";

const LIMIT = 8;

/**
 * To whom the money went: three key figures, then the counterparties that
 * got the most next to the largest single payments, as two cards of equal
 * height on the same grid of rows. Fixed costs are left out of the single
 * payments: rent would otherwise fill that list every month.
 */
export function CounterpartiesTab({
  transactions,
  months,
  payments,
}: {
  transactions: Transaction[];
  months: MonthKey[];
  payments?: RecurringPayment[];
}) {
  const { t } = useTranslation();
  const counterparties = topCounterparties(transactions, Infinity);
  const mostFrequent = counterparties.reduce<(typeof counterparties)[number] | undefined>(
    (most, entry) => (!most || entry.count > most.count ? entry : most),
    undefined,
  );
  const fixed = new Set(payments?.map((payment) => payment.counterparty));
  const expenses = largestExpenses(transactions.filter((transaction) => !fixed.has(transaction.counterparty)), LIMIT);
  const ranks = categoryMatrix(transactions, months).map((row) => row.category);
  return (
    <div className="flex flex-col gap-4">
      <StatRow>
        <StatTile label={t("statistics.largest_counterparty")}>{counterparties[0] ? formatMoney(counterparties[0].amount) : "—"}</StatTile>
        <StatTile label={t("statistics.most_frequent")} className="flex min-w-0">
          {mostFrequent ? (
            <>
              <span className="truncate">{mostFrequent.name}</span>
              <span className="shrink-0">, {mostFrequent.count}×</span>
            </>
          ) : (
            "—"
          )}
        </StatTile>
        <StatTile label={t("statistics.largest_single")}>{expenses[0] ? formatMoney(Math.abs(expenses[0].amount), expenses[0].currency) : "—"}</StatTile>
      </StatRow>
      <div className="grid gap-4 lg:grid-cols-2">
        <TopCounterparties counterparties={counterparties.slice(0, LIMIT)} />
        <LargestExpenses expenses={expenses} colorOf={(category) => rankColor(ranks.indexOf(category))} />
      </div>
    </div>
  );
}