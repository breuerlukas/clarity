import { Link } from "react-router";
import { useTranslation } from "react-i18next";
import { CircleAlert } from "lucide-react";
import type { RecurringPayment } from "@/lib/api";
import { daysBetween } from "@/lib/dates";
import { formatShortDate } from "@/lib/format";
import { paymentName } from "@/lib/overview";

/**
 * A fixed cost whose cancellation deadline is near, as one warning line:
 * what to cancel by when, and how many days are left. Only things that
 * need the owner to act get this line.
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
      className="flex items-center gap-3 rounded-[14px] border border-warn-border bg-warn-surface px-3.5 py-2.5 text-sm font-bold text-warn-text focus-visible:outline-2 focus-visible:outline-primary"
    >
      <CircleAlert className="size-[18px] shrink-0 text-warning" aria-hidden="true" />
      <span className="min-w-0 truncate">{t("subscriptions.reminder_line", { counterparty: paymentName(payment), date: formatShortDate(deadline) })}</span>
      <span className="figures ml-auto shrink-0 text-xs font-extrabold text-warning">
        {t("subscriptions.reminder_days", { count: Math.max(daysLeft, 0) })}
      </span>
    </Link>
  );
}