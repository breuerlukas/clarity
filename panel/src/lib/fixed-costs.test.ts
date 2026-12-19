import { expect, test } from "vitest";
import type { RecurringPayment } from "@/lib/api";
import { dueWithin, nextDue } from "@/lib/fixed-costs";

const payment = (overrides: Partial<RecurringPayment>): RecurringPayment => ({
  key: overrides.counterparty ?? "key",
  counterparty: "Someone",
  category: "SUBSCRIPTIONS",
  amount: 10,
  previous_amount: 10,
  currency: "EUR",
  cycle: "MONTHLY",
  last_date: "2026-11-10",
  next_date: "2026-12-10",
  monthly_amount: 10,
  status: "ACTIVE",
  cancelled_on: null,
  dismissed_last_date: null,
  ignored: false,
  name: null,
  notice_days: null,
  cancel_by: null,
  ...overrides,
});

test("sums what is booked within the days ahead, both ends included", () => {
  const payments = [
    payment({ amount: 74, next_date: "2026-12-09" }),
    payment({ amount: 15.99, next_date: "2027-01-08" }),
    payment({ amount: 63, next_date: "2027-01-09" }),
    payment({ amount: 30, next_date: "2026-12-08" }),
  ];
  expect(dueWithin(payments, "2026-12-09", 30)).toBe(89.99);
});

test("leaves savings plans out of what is due", () => {
  expect(dueWithin([payment({ amount: 250, category: "SAVINGS" })], "2026-12-09", 30)).toBe(0);
});

test("lists bookings and cancellation deadlines soonest first", () => {
  const rent = payment({ counterparty: "Rent", next_date: "2027-01-01" });
  const netflix = payment({ counterparty: "Netflix", next_date: "2027-01-04", cancel_by: "2026-12-21" });
  const events = nextDue([rent, netflix], "2026-12-09", 4);
  expect(events.map((event) => [event.payment.counterparty, event.date, event.deadline])).toEqual([
    ["Netflix", "2026-12-21", true],
    ["Rent", "2027-01-01", false],
    ["Netflix", "2027-01-04", false],
  ]);
});

test("drops days already past and keeps to the limit", () => {
  const missing = payment({ counterparty: "Gym", next_date: "2026-11-16" });
  const due = [1, 2, 3].map((day) => payment({ counterparty: `P${day}`, next_date: `2026-12-1${day}` }));
  expect(nextDue([missing, ...due], "2026-12-09", 2).map((event) => event.payment.counterparty)).toEqual(["P1", "P2"]);
});
