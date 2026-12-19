import { useTranslation } from "react-i18next";
import { CardHeading } from "@/components/panel";
import { LedgerSkeleton } from "@/components/ledger";
import { useSpacePath } from "@/hooks/use-space";
import type { RecurringPayment } from "@/lib/api";
import { formatMoney, formatShortDate } from "@/lib/format";
import { paymentName } from "@/lib/overview";
import { cn } from "@/lib/utils";

const VISIBLE = 4;

/**
 * The next fixed costs in date order, spread over the card's height. The
 * dates before payday are brighter, and a cost with a deadline to cancel
 * names it.
 */
export function UpcomingPayments({
  payments,
  payday,
}: {
  payments?: RecurringPayment[];
  payday?: string;
}) {
  const { t } = useTranslation();
  const path = useSpacePath();
  const next = [...(payments ?? [])]
    .sort((first, second) => first.next_date.localeCompare(second.next_date))
    .slice(0, VISIBLE);
  return (
    <section className="flex min-w-0 flex-[1_1_280px] flex-col justify-between rounded-[22px] border bg-card px-[22px] py-5">
      <div className="mb-1.5">
        <CardHeading title={t("overview.due_soon")} viewAll={path("/subscriptions")} />
      </div>
      {payments?.length === 0 && <p className="text-sm text-muted-foreground">{t("overview.fixed_empty")}</p>}
      {!payments && <LedgerSkeleton rows={VISIBLE} />}
      {next.map((payment, index) => (
        <div key={`${payment.counterparty}-${payment.cycle}`} className={cn("flex items-center gap-3 py-[9px]", index > 0 && "border-t border-divider")}>
          <span className={cn("figures w-11 shrink-0 text-xs font-extrabold", payday && payment.next_date < payday ? "text-foreground" : "text-muted-foreground")}>
            {formatShortDate(payment.next_date)}
          </span>
          <span className="grid min-w-0 flex-1">
            <span className="truncate text-sm font-bold">{paymentName(payment)}</span>
            {payment.cancel_by && <span className="truncate text-xs font-bold text-warning">{t("subscriptions.cancel_by", { date: formatShortDate(payment.cancel_by) })}</span>}
          </span>
          <span className="figures text-sm font-extrabold">{formatMoney(payment.amount, payment.currency)}</span>
        </div>
      ))}
    </section>
  );
}