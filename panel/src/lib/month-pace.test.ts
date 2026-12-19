import { expect, it } from "vitest";
import type { Transaction } from "@/lib/api";
import { monthPace } from "@/lib/month-pace";

const booking = (date: string, amount: number, category = "groceries") => ({ date, amount, category }) as Transaction;

it("sums the spending of both months day by day", () => {
  const pace = monthPace(
    [
      booking("2026-03-01", -10),
      booking("2026-03-03", -5.5),
      booking("2026-03-03", 100),
      booking("2026-03-04", -99),
      booking("2026-02-02", -20),
      booking("2026-02-28", -30),
      booking("2026-01-15", -70),
    ],
    "2026-03-03",
  );
  expect(pace.current).toEqual([0, 10, 10, 15.5]);
  expect(pace.previous.length).toBe(29);
  expect(pace.previous.at(-1)).toBe(50);
  expect(pace.previousByNow).toBe(20);
  expect(pace.days).toBe(31);
});

it("takes the last day of a shorter month before", () => {
  const pace = monthPace([booking("2026-02-28", -30)], "2026-03-31");
  expect(pace.previousByNow).toBe(30);
});

it("leaves out money moved between own accounts", () => {
  expect(monthPace([booking("2026-03-02", -500, "TRANSFER")], "2026-03-05").current.at(-1)).toBe(0);
});