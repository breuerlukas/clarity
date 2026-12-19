import type { Transaction } from "@/lib/api";
import { monthRange, shiftMonth } from "@/lib/dates";
import { isCounted } from "@/lib/statistics";

export interface MonthPace {
  /** Spent in the running month by the end of each day; index 0 is its start, at 0. */
  current: number[];
  /** The same for the whole month before. */
  previous: number[];
  /** Days of the longer of the two months, the width both lines share. */
  days: number;
  /** What the month before had come to by today's day of the month. */
  previousByNow: number;
}

const daysIn = (month: string) => Number(monthRange(month).to.slice(8));

/**
 * What was spent by the end of each day of a month up to `days`, as a
 * running sum. Money moved between own accounts does not count.
 */
function runningSpending(transactions: Transaction[], month: string, days: number): number[] {
  const cents = Array.from({ length: days + 1 }, () => 0);
  for (const transaction of transactions) {
    const day = Number(transaction.date.slice(8, 10));
    if (transaction.amount < 0 && transaction.date.startsWith(month) && day <= days && isCounted(transaction)) {
      cents[day] -= Math.round(transaction.amount * 100);
    }
  }
  let sum = 0;
  return cents.map((amount) => (sum += amount) / 100);
}

/**
 * How the spending of the running month builds up day by day, against the
 * month before: whether money leaves faster or slower than last time. A
 * day the shorter month does not have counts as its last one.
 */
export function monthPace(transactions: Transaction[], today: string): MonthPace {
  const month = today.slice(0, 7);
  const before = shiftMonth(month, -1);
  const day = Number(today.slice(8, 10));
  const previous = runningSpending(transactions, before, daysIn(before));
  return {
    current: runningSpending(transactions, month, day),
    previous,
    days: Math.max(daysIn(month), daysIn(before)),
    previousByNow: previous[Math.min(day, previous.length - 1)],
  };
}