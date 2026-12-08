import { Link } from "react-router";
import { useTranslation } from "react-i18next";
import { ChevronRight } from "lucide-react";
import type { RecurringPayment } from "@/lib/api";
import { daysBetween } from "@/lib/dates";
import { formatDate, formatMoney } from "@/lib/format";
import i18n from "@/locales/i18n";
import { paymentName } from "@/lib/overview";

/**
 * A fixed cost whose cancellation deadline is near. The deadline sits in a
 * calendar tile on the left, since that date is what the owner has to act
 * on; the renewal and its price follow as the reason why.
 */
export function CancelReminder({
  payment,
  today,
  to,
}: {
  payment: RecurringPayment;
  today: string;
  to: string;
}) {
  const { t } = useTranslation();
  const deadline = payment.cancel_by ?? payment.next_date;
  const daysLeft = daysBetween(today, deadline);
  return (
    <Link
      to={to}
      className="group flex items-center gap-4 rounded-3xl border bg-card p-3 pr-4 transition-colors hover:bg-raised focus-visible:outline-2 focus-visible:outline-primary"
    >
      <DeadlineTile date={deadline} />
      <div className="grid min-w-0 flex-1 gap-0.5">
        <b className="truncate font-semibold">
          {t("subscriptions.reminder_title", { counterparty: paymentName(payment) })}
        </b>
        <span className="text-sm text-muted-foreground">
          {t("subscriptions.reminder_renewal", {
            renewal: formatDate(payment.next_date),
            amount: formatMoney(Math.abs(payment.amount), payment.currency),
          })}
        </span>
      </div>
      <span className="hidden shrink-0 rounded-full bg-warning/12 px-3 py-1 text-sm font-semibold text-warning sm:inline">
        {t("subscriptions.reminder_days", { count: Math.max(daysLeft, 0) })}
      </span>
      <ChevronRight
        className="size-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none"
        aria-hidden="true"
      />
    </Link>
  );
}

function DeadlineTile({ date }: { date: string }) {
  const day = new Date(`${date}T12:00:00`);
  const month = new Intl.DateTimeFormat(i18n.resolvedLanguage, { month: "short" }).format(day);
  return (
    <span className="grid w-14 shrink-0 overflow-hidden rounded-2xl border border-warning/30 text-center">
      <span className="bg-warning py-0.5 text-[11px] font-semibold text-white dark:text-background">
        {month}
      </span>
      <span className="figures py-1.5 text-xl leading-none font-extrabold text-warning">
        {day.getDate()}
      </span>
    </span>
  );
}
