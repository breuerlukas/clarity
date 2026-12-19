import { useTranslation } from "react-i18next";
import { StatRow, StatTile } from "@/components/panel";
import type { RecurringPayment } from "@/lib/api";
import { formatMoney, formatPercent } from "@/lib/format";
import { total } from "@/lib/overview";
import { monthlyAverages, type MonthStatistic } from "@/lib/statistics";

/**
 * Four key figures as tiles in one row: the averages over the complete
 * months of the range, and what the fixed costs take each month. The
 * savings rate is green while money is kept and orange when it is not.
 */
export function KeyFigures({
  statistics,
  payments,
}: {
  statistics: MonthStatistic[];
  payments?: RecurringPayment[];
}) {
  const { t } = useTranslation();
  const averages = monthlyAverages(statistics);
  const fixed = payments ? total(payments.map((payment) => payment.monthly_amount)) : null;
  return (
    <StatRow>
      <StatTile label={t("statistics.average_in_short")}>{averages.income === null ? "—" : formatMoney(averages.income)}</StatTile>
      <StatTile label={t("statistics.average_out_short")}>{averages.spending === null ? "—" : formatMoney(averages.spending)}</StatTile>
      <StatTile
        label={t("statistics.average_savings")}
        className={averages.savingsRate === null ? undefined : averages.savingsRate >= 0 ? "text-positive" : "text-warning"}
      >
        {averages.savingsRate === null ? "—" : formatPercent(averages.savingsRate)}
      </StatTile>
      <StatTile label={t("statistics.fixed_short")}>{fixed === null ? "—" : formatMoney(fixed)}</StatTile>
    </StatRow>
  );
}