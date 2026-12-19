import type { RecurringPayment } from "@/lib/api";
import { addDays } from "@/lib/dates";
import { total } from "@/lib/overview";

/** Savings plans are money put aside, not a cost. */
const isCost = (payment: RecurringPayment) => payment.category !== "SAVINGS";

/**
 * What the running fixed costs take from the account between today and
 * the given number of days ahead, both ends included. Each payment counts
 * once, with its next booking.
 */
export function dueWithin(payments: RecurringPayment[], today: string, days: number): number {
  const until = addDays(today, days);
  return total(
    payments.filter((payment) => isCost(payment) && payment.next_date >= today && payment.next_date <= until).map((payment) => payment.amount),
  );
}

export interface DueEvent {
  date: string;
  payment: RecurringPayment;
  /** The last day to cancel rather than the day it is booked. */
  deadline: boolean;
}

/**
 * What comes up next, soonest first: the next booking of every payment
 * and, where a notice period is set, the last day to cancel it. Days
 * already past are left out; on the same day the deadline comes first,
 * since it is the one to act on.
 */
export function nextDue(payments: RecurringPayment[], today: string, limit: number): DueEvent[] {
  const events = payments.flatMap((payment) => [
    { date: payment.next_date, payment, deadline: false },
    ...(payment.cancel_by ? [{ date: payment.cancel_by, payment, deadline: true }] : []),
  ]);
  return events
    .filter((event) => event.date >= today)
    .sort((first, second) => first.date.localeCompare(second.date) || Number(second.deadline) - Number(first.deadline))
    .slice(0, limit);
}
