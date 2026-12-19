import { useState } from "react";
import { useTranslation } from "react-i18next";
import { FiguresSkeleton, ListGridSkeleton } from "@/components/skeletons";
import { PageHeader } from "@/components/panel";
import { Notice } from "@/components/notice";
import { useAllRecurringPayments } from "@/hooks/use-finances";
import type { Category, RecurringPayment } from "@/lib/api";
import { isoDate } from "@/lib/dates";
import { formatMoney } from "@/lib/format";
import { total, yearly } from "@/lib/overview";
import { FixedCostFigures, FixedCostsList } from "@/pages/subscriptions/fixed-costs-list";
import { NextDue } from "@/pages/subscriptions/next-due";
import { SubscriptionDialog } from "@/pages/subscriptions/subscription-dialog";

/**
 * Groups by what the money is for, so the page reads like a budget instead
 * of one long mixed list. Anything not named here lands in "other".
 */
const GROUPS: { key: string; categories?: Category[] }[] = [
  { key: "home", categories: ["HOUSING", "UTILITIES"] },
  { key: "subscriptions", categories: ["SUBSCRIPTIONS"] },
  { key: "insurance", categories: ["INSURANCE"] },
  { key: "other" },
  { key: "savings", categories: ["SAVINGS"] },
];

const NAMED = new Set(GROUPS.flatMap((group) => group.categories ?? []));

/**
 * Subscriptions and other fixed costs: the totals as tiles, what is due
 * next, then the groups as cards in two columns with what each costs a
 * year. Ended ones leave the totals and wait in their own dimmed card
 * until they drop out of the history. Ones the owner said are none don't
 * show at all.
 */
export function SubscriptionsPage() {
  const { t } = useTranslation();
  const recurring = useAllRecurringPayments();
  const [selected, setSelected] = useState<RecurringPayment | null>(null);
  const today = isoDate(new Date());
  const counted = recurring.data?.filter((payment) => !payment.ignored) ?? [];
  const running = counted.filter((payment) => payment.status !== "ENDED");
  const ended = counted.filter((payment) => payment.status === "ENDED");
  const groups = GROUPS.map((group) => ({
    key: group.key,
    payments: running.filter((payment) =>
      group.categories ? group.categories.includes(payment.category) : !NAMED.has(payment.category),
    ),
  })).filter((group) => group.payments.length > 0);
  return (
    <div className="flex flex-col gap-4">
      <PageHeader title={t("nav.subscriptions")} flush />
      {recurring.isError && <Notice>{t("common.error")}</Notice>}
      {recurring.data ? (
        <>
          <FixedCostFigures payments={running} today={today} />
          <NextDue payments={running} today={today} onSelect={setSelected} />
          <div className="flex flex-wrap gap-4">
            {groups.length === 0 && <FixedCostsList payments={[]} title={t("nav.subscriptions")} onSelect={setSelected} />}
            {groups.map((group) => (
              <FixedCostsList
                key={group.key}
                payments={group.payments}
                onSelect={setSelected}
                title={t(`subscriptions.group_${group.key}`)}
                aside={t("subscriptions.per_month", {
                  amount: formatMoney(total(group.payments.map(yearly)) / 12),
                })}
              />
            ))}
            {ended.length > 0 && <FixedCostsList payments={ended} title={t("subscriptions.group_ended")} dimmed onSelect={setSelected} />}
          </div>
        </>
      ) : (
        <>
          <FiguresSkeleton count={3} />
          <ListGridSkeleton rows={5} className="gap-4" />
        </>
      )}
      <SubscriptionDialog payment={selected} onClose={() => setSelected(null)} />
    </div>
  );
}