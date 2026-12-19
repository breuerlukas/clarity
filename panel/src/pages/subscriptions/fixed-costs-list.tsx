import { useTranslation } from "react-i18next";
import { StatRow, StatTile } from "@/components/panel";
import type { RecurringPayment } from "@/lib/api";
import { dueWithin } from "@/lib/fixed-costs";
import { formatDate, formatMoney, formatShortDate } from "@/lib/format";
import { paymentName, total, yearly } from "@/lib/overview";
import { cn } from "@/lib/utils";

const DAYS_AHEAD = 30;

/**
 * What the fixed costs take a month, a year and in the next 30 days.
 * Savings plans are money put aside, not a cost, so they stay out.
 */
export function FixedCostFigures({ payments, today }: { payments: RecurringPayment[]; today: string }) {
  const { t } = useTranslation();
  const perYear = total(payments.filter((payment) => payment.category !== "SAVINGS").map(yearly));
  return (
    <StatRow>
      <StatTile label={t("subscriptions.monthly")}>{formatMoney(perYear / 12)}</StatTile>
      <StatTile label={t("subscriptions.yearly")}>{formatMoney(perYear)}</StatTile>
      <StatTile label={t("subscriptions.next_30_days")}>{formatMoney(dueWithin(payments, today, DAYS_AHEAD))}</StatTile>
    </StatRow>
  );
}

/**
 * One group of what leaves the account on its own, largest first, as rows
 * split by hairlines: the name with what changed about it, its rhythm,
 * next booking and last day to cancel, the amount and what that makes a
 * year. Choosing one opens
 * what the owner can tell about it. `dimmed` is for the ended ones.
 */
export function FixedCostsList({
  payments,
  title,
  aside,
  dimmed = false,
  onSelect,
}: {
  payments: RecurringPayment[];
  title: string;
  aside?: string;
  dimmed?: boolean;
  onSelect: (payment: RecurringPayment) => void;
}) {
  const { t } = useTranslation();
  return (
    <section className={cn("flex min-w-0 flex-[1_1_440px] flex-col rounded-[24px] border bg-card px-5 pt-[18px] pb-2", dimmed && "opacity-70")}>
      <div className="flex items-baseline justify-between gap-3 pb-2.5">
        <h2 className="text-base font-bold">{title}</h2>
        {aside && <span className="figures text-[13px] font-semibold text-muted-foreground">{aside}</span>}
      </div>
      {payments.length === 0 && <p className="pb-3 text-sm text-muted-foreground">{t("overview.fixed_empty")}</p>}
      <ul>
        {[...payments].sort((first, second) => yearly(second) - yearly(first)).map((payment) => (
          <li key={payment.key} className="border-t border-divider">
            <button
              type="button"
              onClick={() => onSelect(payment)}
              className="-mx-2 flex w-[calc(100%+1rem)] items-center gap-3 rounded-[10px] px-2 py-[9px] text-left transition-colors hover:bg-raised"
            >
              <span className="grid min-w-0 flex-1 gap-[3px]">
                <span className="flex min-w-0 flex-wrap items-center gap-2 text-sm font-bold">
                  <span className="max-w-full truncate">{paymentName(payment)}</span>
                  <PriceChange payment={payment} />
                  <StatusBadge payment={payment} />
                </span>
                <span className="figures truncate text-xs text-muted-foreground">
                  {t(`cycle.${payment.cycle}`)}, <NextBooking payment={payment} />
                  {payment.status === "ACTIVE" && !payment.cancelled_on && payment.cancel_by && ` · ${t("subscriptions.cancel_by", { date: formatShortDate(payment.cancel_by) })}`}
                </span>
              </span>
              <span className="grid shrink-0 justify-items-end gap-[3px]">
                <span className="figures text-[15px] font-extrabold whitespace-nowrap">{formatMoney(-payment.amount, payment.currency)}</span>
                <span className="figures text-xs whitespace-nowrap text-muted-foreground">
                  {t("subscriptions.per_year", { amount: formatMoney(yearly(payment), payment.currency) })}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** When it is booked next, since when it is overdue, or when it was last paid. */
function NextBooking({ payment }: { payment: RecurringPayment }) {
  const { t } = useTranslation();
  if (payment.status === "ENDED") {
    return t("subscriptions.last_paid", { date: formatDate(payment.last_date) });
  }
  if (payment.status === "MISSING") {
    return t("subscriptions.due_since", { date: formatDate(payment.next_date) });
  }
  return formatDate(payment.next_date);
}

const BADGE = "figures rounded-full px-2 py-[3px] text-[11px] leading-none font-extrabold whitespace-nowrap";
const QUIET_BADGE = `${BADGE} bg-raised-strong text-icon-ink`;

/** Missing, cancelled or ended; the day to cancel by sits in the line beneath. */
function StatusBadge({ payment }: { payment: RecurringPayment }) {
  const { t } = useTranslation();
  if (payment.status === "ENDED") {
    return <span className={QUIET_BADGE}>{t(payment.cancelled_on ? "subscriptions.cancelled" : "subscriptions.status_ENDED")}</span>;
  }
  if (payment.cancelled_on) {
    return <span className={QUIET_BADGE}>{t("subscriptions.ends_on", { date: formatDate(payment.cancelled_on) })}</span>;
  }
  return payment.status === "MISSING" ? <span className={`${BADGE} bg-negative text-on-brand`}>{t("subscriptions.status_MISSING")}</span> : null;
}

/**
 * How much the last booking differed from the one before: orange when it
 * got more expensive, green when cheaper. Whole euros drop their cents.
 */
function PriceChange({ payment }: { payment: RecurringPayment }) {
  const difference = payment.amount - payment.previous_amount;
  if (Math.abs(difference) < 0.01) {
    return null;
  }
  const whole = Math.abs(difference - Math.round(difference)) < 0.005;
  return (
    <span className={cn(BADGE, difference > 0 ? "bg-warning text-on-brand" : "bg-tint text-brand-text")}>
      {formatMoney(difference, payment.currency, { signed: true, whole })}
    </span>
  );
}