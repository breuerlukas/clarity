import { useTranslation } from "react-i18next";
import { Panel } from "@/components/panel";
import { Skeleton } from "@/components/ui/skeleton";
import { ActivityHeatmap } from "@/components/charts/activity-heatmap";
import type { Transaction } from "@/lib/api";
import { isoDate } from "@/lib/dates";

/**
 * One square per day for the last weeks: half a year when it shares the
 * row evenly with the budgets, a whole year when it has the row to itself,
 * so the squares stay small.
 */
export function ActivityCard({ transactions, weeks }: { transactions?: Transaction[]; weeks: number }) {
  const { t } = useTranslation();
  const today = new Date();
  const from = new Date(today);
  from.setDate(from.getDate() - weeks * 7 + 1);
  return (
    <Panel title={t("statistics.activity")} className="flex-[1_1_360px]">
      {transactions ? (
        <ActivityHeatmap transactions={transactions} from={isoDate(from)} to={isoDate(today)} />
      ) : (
        <Skeleton className="h-40 rounded-[14px]" aria-busy="true" />
      )}
    </Panel>
  );
}