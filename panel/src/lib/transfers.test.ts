import { expect, test } from "vitest";
import type { Transaction } from "@/lib/api";
import { mergeTransfers } from "@/lib/transfers";

function booking(id: string, account: string, amount: number, category = "TRANSFER", date = "2026-12-08"): Transaction {
  return { id, account, date, amount, currency: "EUR", counterparty: id, description: "", category };
}

test("shows the two legs of a transfer as one entry, led by the outgoing one", () => {
  const arrived = booking("in", "paypal", 254.78);
  const left = booking("out", "giro", -254.78);
  expect(mergeTransfers([arrived, left])).toEqual([{ transaction: left, incoming: arrived }]);
});

test("keeps the place of the first leg among other bookings", () => {
  const shop = booking("shop", "giro", -10, "GROCERIES");
  const left = booking("out", "giro", -50);
  const arrived = booking("in", "savings", 50);
  expect(mergeTransfers([left, shop, arrived]).map((entry) => entry.transaction.id)).toEqual(["out", "shop"]);
});

test("leaves a transfer alone without its other leg", () => {
  const left = booking("out", "giro", -50);
  const otherDay = booking("in", "savings", 50, "TRANSFER", "2026-12-09");
  const sameAccount = booking("back", "giro", 50);
  const otherAmount = booking("less", "savings", 49.99);
  expect(mergeTransfers([left, otherDay, sameAccount, otherAmount])).toHaveLength(4);
});

test("pairs each leg only once", () => {
  const entries = mergeTransfers([booking("a", "giro", -50), booking("b", "savings", 50), booking("c", "giro", -50)]);
  expect(entries.map((entry) => [entry.transaction.id, entry.incoming?.id])).toEqual([["a", "b"], ["c", undefined]]);
});

test("never pairs bookings that are not transfers", () => {
  expect(mergeTransfers([booking("a", "giro", -50, "GROCERIES"), booking("b", "savings", 50, "SALARY")])).toHaveLength(2);
});