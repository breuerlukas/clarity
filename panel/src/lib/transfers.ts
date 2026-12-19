import type { Transaction } from "@/lib/api";

/** A row of the list: one booking, or a transfer with the leg it arrived as. */
export interface LedgerEntry {
  /** The booking itself; for a transfer the leg that left an account. */
  transaction: Transaction;
  /** The leg that arrived on the other account, when both are known. */
  incoming?: Transaction;
}

const cents = (amount: number) => Math.round(amount * 100);

function isOtherLeg(first: Transaction, second: Transaction) {
  return (
    second.category === "TRANSFER" &&
    second.date === first.date &&
    second.account !== first.account &&
    cents(second.amount) !== 0 &&
    cents(second.amount) + cents(first.amount) === 0
  );
}

/**
 * Money moved between two own accounts is booked twice, once leaving and
 * once arriving. The two legs (same day, opposite amounts, different
 * accounts, both transfers) become one entry where the first of them
 * stood; a transfer whose other leg is not in the list stays on its own.
 */
export function mergeTransfers(transactions: Transaction[]): LedgerEntry[] {
  const merged = new Set<string>();
  const entries: LedgerEntry[] = [];
  for (const transaction of transactions) {
    if (merged.has(transaction.id)) {
      continue;
    }
    const other =
      transaction.category === "TRANSFER"
        ? transactions.find((candidate) => !merged.has(candidate.id) && candidate.id !== transaction.id && isOtherLeg(transaction, candidate))
        : undefined;
    if (!other) {
      entries.push({ transaction });
      continue;
    }
    merged.add(transaction.id).add(other.id);
    entries.push(transaction.amount < 0 ? { transaction, incoming: other } : { transaction: other, incoming: transaction });
  }
  return entries;
}