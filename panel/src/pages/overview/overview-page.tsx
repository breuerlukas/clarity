import { useTranslation } from "react-i18next";
import { Notice } from "@/components/notice";
import { HeroSkeleton } from "@/components/skeletons";
import { PageHeader } from "@/components/panel";
import { SyncButton } from "@/components/sync-button";
import { useCashWallet } from "@/hooks/use-cash";
import { useBudgets } from "@/hooks/use-categories";
import { useConnections, useHistory, useRecurringPayments } from "@/hooks/use-finances";
import { useGoals } from "@/hooks/use-goals";
import { useInvestments } from "@/hooks/use-investments";
import { useSpace, useSpacePath } from "@/hooks/use-space";
import { budgetUsage, cashAccount, monthlyBudget, spendingRoom } from "@/lib/budget";
import { isoDate } from "@/lib/dates";
import { setAsideForGoals } from "@/lib/goals";
import { formatLongDay, formatMoney } from "@/lib/format";
import { depotPerformance } from "@/lib/investments";
import { cancellationReminders, total } from "@/lib/overview";
import { CancelReminder } from "@/pages/overview/cancel-reminder";
import { SpendingRoomCard } from "@/pages/overview/spending-room-card";
import { BudgetsCard } from "@/pages/overview/budgets-card";
import { InvestmentsCard } from "@/pages/overview/investments-card";
import { GoalsStrip } from "@/pages/overview/goals-strip";
import { ActivityCard } from "@/pages/overview/activity-card";
import { BalanceCard } from "@/pages/overview/balance-card";
import { UpcomingPayments } from "@/pages/overview/upcoming-payments";
import { RecentTransactions } from "@/pages/overview/recent-transactions";
import { EmptyOverview } from "@/pages/overview/empty-overview";

/**
 * Top to bottom: what needs acting on; what is free until payday next to
 * the depot as equals; the accounts across the page, their course beside
 * the list of them; the latest bookings next to what is due soon; the
 * budgets next to a small activity map; and the savings goals. The
 * header carries the date and everything owned as one small number.
 */
export function OverviewPage() {
  const { t } = useTranslation();
  const connections = useConnections();
  const recurring = useRecurringPayments();
  const history = useHistory();
  const cash = useCashWallet();
  const budgets = useBudgets();
  const goals = useGoals();
  const investments = useInvestments();
  const path = useSpacePath();
  const space = useSpace();
  if (connections.data?.length === 0) {
    return <EmptyOverview />;
  }
  const accounts = connections.data?.flatMap((connection) => connection.accounts);
  const everyday = accounts && cash.data ? [...accounts, cashAccount(cash.data, t("cash.title"))] : null;
  const room =
    everyday && recurring.data && history.data && goals.data
      ? spendingRoom(everyday, recurring.data, history.data, new Date(), setAsideForGoals(goals.data, everyday))
      : null;
  const usage = room && history.data && budgets.data?.length ? budgetUsage(budgets.data, history.data, room.cycleStart) : null;
  const today = isoDate(new Date());
  const reminders = cancellationReminders(recurring.data ?? [], today);
  const positions = investments.data?.positions ?? [];
  const worth = accounts && cash.data && investments.data ? total([...accounts.map((account) => account.balance ?? 0), cash.data.balance, depotPerformance(positions).value]) : null;
  return (
    <div className="flex flex-col gap-4">
      <PageHeader title={t("nav.overview")} subtitle={formatLongDay(today)} flush>
        {worth !== null && (
          <div className="mr-2 grid justify-items-end gap-px">
            <span className="text-xs font-semibold text-muted-foreground">{t("overview.worth")}</span>
            <span className="figures text-base leading-tight font-extrabold">{formatMoney(worth)}</span>
          </div>
        )}
        <SyncButton connections={connections.data} compact />
      </PageHeader>
      {(connections.isError || recurring.isError || history.isError || cash.isError || goals.isError) && (
        <Notice>{t("common.error")}</Notice>
      )}
      {reminders.map((payment) => (
        <CancelReminder key={payment.key} payment={payment} today={today} to={path("/subscriptions")} />
      ))}
      <div className="flex flex-wrap gap-4">
        {room && recurring.data && history.data ? (
          <SpendingRoomCard room={room} budget={monthlyBudget(space.monthly_budget, room, recurring.data, history.data)} />
        ) : (
          <HeroSkeleton chartHeight={72} className="flex-[1_1_440px]" />
        )}
        {investments.data && positions.length > 0 && <InvestmentsCard positions={positions} prices={investments.data.prices} viewAll={path("/investments")} />}
      </div>
      {accounts && history.data ? (
        <BalanceCard accounts={accounts} cash={cash.data} history={history.data} viewAll={path("/accounts")} />
      ) : (
        <HeroSkeleton chartHeight={150} />
      )}
      <div className="flex flex-wrap gap-4">
        <RecentTransactions transactions={history.data} />
        <UpcomingPayments payments={recurring.data} payday={room?.payday} />
      </div>
      <div className="flex flex-wrap gap-4">
        {usage && room && <BudgetsCard usage={usage} progress={room.progress} daysLeft={room.daysLeft} />}
        <ActivityCard transactions={history.data} weeks={usage ? 26 : 52} />
      </div>
      {goals.data && everyday && goals.data.length > 0 && <GoalsStrip goals={goals.data} accounts={everyday} today={today} to={path("/goals")} />}
    </div>
  );
}