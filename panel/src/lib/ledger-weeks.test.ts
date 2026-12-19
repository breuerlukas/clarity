import { expect, test } from "vitest";
import type { Transaction } from "@/lib/api";
import { groupByWeek, weekStart } from "@/lib/ledger-weeks";

const entry = (id: string, date: string, amount: number, category = "groceries") => ({
  transaction: { id, date, amount, category } as Transaction,
});

test("a week starts on its Monday", () => {
  expect(weekStart("2026-12-20")).toBe("2026-12-14");
  expect(weekStart("2026-12-14")).toBe("2026-12-14");
});

test("groups by week, then by day, and sums what counts", () => {
  const weeks = groupByWeek([
    entry("a", "2026-12-19", -10),
    entry("b", "2026-12-19", -5),
    entry("c", "2026-12-15", 20),
    entry("d", "2026-12-13", -7),
  ]);
  expect(weeks.map((week) => [week.from, week.to, week.count, week.sum])).toEqual([
    ["2026-12-14", "2026-12-20", 3, 5],
    ["2026-12-07", "2026-12-13", 1, -7],
  ]);
  expect(weeks[0].days.map(([day, entries]) => [day, entries.length])).toEqual([
    ["2026-12-19", 2],
    ["2026-12-15", 1],
  ]);
});