import { addDays } from "@/lib/dates";
import { total } from "@/lib/overview";
import { isCounted } from "@/lib/statistics";
import type { LedgerEntry } from "@/lib/transfers";

export interface LedgerWeek {
  /** The week's Monday, which names it. */
  from: string;
  to: string;
  days: [string, LedgerEntry[]][];
  count: number;
  /** What the week came to, without money moved between own accounts. */
  sum: number;
}

/** The Monday of the week a day lies in. */
export function weekStart(date: string): string {
  const weekday = (new Date(`${date}T12:00:00`).getDay() + 6) % 7;
  return addDays(date, -weekday);
}

/** What a set of entries came to: its bookings without own transfers. */
export function ledgerSum(entries: LedgerEntry[]): number {
  return total(entries.map((entry) => entry.transaction).filter(isCounted).map((transaction) => transaction.amount));
}

/**
 * The entries by calendar week and, inside a week, by day, both in the
 * order the entries come in. A long period then reads as a short list of
 * weeks, each of which can be opened.
 */
export function groupByWeek(entries: LedgerEntry[]): LedgerWeek[] {
  const weeks = new Map<string, Map<string, LedgerEntry[]>>();
  for (const entry of entries) {
    const { date } = entry.transaction;
    const days = weeks.get(weekStart(date)) ?? new Map<string, LedgerEntry[]>();
    days.set(date, [...(days.get(date) ?? []), entry]);
    weeks.set(weekStart(date), days);
  }
  return [...weeks.entries()].map(([from, days]) => {
    const all = [...days.values()].flat();
    return { from, to: addDays(from, 6), days: [...days.entries()], count: all.length, sum: ledgerSum(all) };
  });
}