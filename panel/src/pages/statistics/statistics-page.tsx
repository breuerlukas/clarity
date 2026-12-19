import { useSearchParams } from "react-router";
import { useTranslation } from "react-i18next";
import { ChartColumn, ChartPie, Store } from "lucide-react";
import { ChartPanelSkeleton, FiguresSkeleton } from "@/components/skeletons";
import { PageHeader } from "@/components/panel";
import { PeriodPicker } from "@/components/period-picker";
import { Notice } from "@/components/notice";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useConnections, useRecurringPayments, useTransactionsBetween } from "@/hooks/use-finances";
import { usePeriodParam } from "@/hooks/use-period-param";
import { isoDate } from "@/lib/dates";
import { periodMonths, periodRange } from "@/lib/period";
import { OverviewTab } from "@/pages/statistics/overview-tab";
import { CategoriesTab } from "@/pages/statistics/categories-tab";
import { CounterpartiesTab } from "@/pages/statistics/counterparties-tab";

const TABS = ["overview", "categories", "counterparties"] as const;
type Tab = (typeof TABS)[number];

/**
 * The longer view, split into tabs so each question gets its own page:
 * how money flows, where it goes by category, and to whom. The period is
 * picked in the page header and holds for every tab.
 */
export function StatisticsPage() {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const [period, setPeriod] = usePeriodParam("rolling");
  const tab: Tab = TABS.find((entry) => entry === params.get("tab")) ?? "overview";
  const range = periodRange(period);
  const fromStartToToday = useTransactionsBetween(range.from, isoDate(new Date()));
  const connections = useConnections();
  const recurring = useRecurringPayments();
  const inPeriod = (fromStartToToday.data ?? []).filter((transaction) => transaction.date <= range.to);
  const oldest = inPeriod.reduce<string | undefined>((min, transaction) => (!min || transaction.date < min ? transaction.date : min), undefined);
  const months = periodMonths(period, new Date(), oldest);
  const setTab = (next: string) =>
    setParams(
      (previous) => {
        const updated = new URLSearchParams(previous);
        if (next === "overview") {
          updated.delete("tab");
        } else {
          updated.set("tab", next);
        }
        return updated;
      },
      { replace: true },
    );
  return (
    <div className="flex flex-col gap-4">
      <PageHeader title={t("nav.statistics")} flush>
        <PeriodPicker period={period} kinds={["quarter", "year", "rolling", "custom", "all"]} onChange={setPeriod} />
      </PageHeader>
      {fromStartToToday.isError && <Notice>{t("common.error")}</Notice>}
      <Tabs value={tab} onValueChange={setTab}>
        <div className="flex">
          <TabsList>
            <TabsTrigger value="overview"><ChartColumn />{t("statistics.tab_overview")}</TabsTrigger>
            <TabsTrigger value="categories"><ChartPie />{t("statistics.tab_categories")}</TabsTrigger>
            <TabsTrigger value="counterparties"><Store />{t("statistics.tab_counterparties")}</TabsTrigger>
          </TabsList>
        </div>
        {fromStartToToday.data ? (
          <>
            <TabsContent value="overview">
              <OverviewTab
                transactions={inPeriod}
                untilToday={fromStartToToday.data}
                months={months}
                connections={connections.data}
                payments={recurring.data}
                from={range.from}
                to={range.to}
              />
            </TabsContent>
            <TabsContent value="categories">
              <CategoriesTab transactions={inPeriod} months={months} />
            </TabsContent>
            <TabsContent value="counterparties">
              <CounterpartiesTab transactions={inPeriod} months={months} payments={recurring.data} />
            </TabsContent>
          </>
        ) : (
          <div className="mt-4 grid gap-4">
            <FiguresSkeleton />
            <div className="grid gap-4 xl:grid-cols-2">
              <ChartPanelSkeleton height={300} />
              <ChartPanelSkeleton height={300} />
            </div>
          </div>
        )}
      </Tabs>
    </div>
  );
}
