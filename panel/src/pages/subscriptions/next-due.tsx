import { useTranslation } from "react-i18next";
import { Panel } from "@/components/panel";
import type { RecurringPayment } from "@/lib/api";
import { daysBetween } from "@/lib/dates";
import { nextDue } from "@/lib/fixed-costs";
import { formatMoney, formatShortDate } from "@/lib/format";
import { paymentName } from "@/lib/overview";
import { cn } from "@/lib/utils";

const COLUMNS = 4;

/** "Morgen" or "Heute" for a day that near, in the panel's language. */
function nearDay(days: number, language: string | undefined): string | null {
  if (days > 1) {
    return null;
  }
  const word = new Intl.RelativeTimeFormat(language, { numeric: "auto" }).format(days, "day");
  return word.charAt(0).toLocaleUpperCase(language) + word.slice(1);
}

/**
 * The next four things on the calendar in columns split by hairlines:
 * bookings and the last days to cancel. The very next one has a green
 * date; a deadline says so and names what to cancel.
 */
export function NextDue({
  payments,
  today,
  onSelect,
}: {
  payments: RecurringPayment[];
  today: string;
  onSelect: (payment: RecurringPayment) => void;
}) {
  const { t, i18n } = useTranslation();
  const events = nextDue(payments, today, COLUMNS);
  if (events.length === 0) {
    return null;
  }
  return (
    <Panel title={t("subscriptions.next_due")} className="py-[18px]">
      <div className="flex flex-wrap gap-x-5 gap-y-3.5">
        {events.map((event, index) => {
          const near = nearDay(daysBetween(today, event.date), i18n.resolvedLanguage);
          const date = formatShortDate(event.date);
          return (
            <button
              key={`${event.payment.key}-${event.deadline}`}
              type="button"
              onClick={() => onSelect(event.payment)}
              className={cn("grid min-w-0 flex-[1_1_170px] content-start gap-1 text-left", index > 0 && "border-l border-divider pl-5")}
            >
              <span className={cn("figures text-xs font-extrabold", index === 0 ? "text-brand-text" : "text-muted-foreground")}>
                {event.deadline ? t("subscriptions.deadline", { date }) : near ? `${near}, ${date}` : date}
              </span>
              <span className="truncate text-sm font-bold">
                {event.deadline ? t("subscriptions.cancel_name", { name: paymentName(event.payment) }) : paymentName(event.payment)}
              </span>
              <span className="figures text-sm font-extrabold">{formatMoney(event.payment.amount, event.payment.currency)}</span>
            </button>
          );
        })}
      </div>
    </Panel>
  );
}