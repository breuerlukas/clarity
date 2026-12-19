import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Banknote, Split } from "lucide-react";
import { Amount } from "@/components/amount";
import { CategoryIcon } from "@/components/category-icon";
import { useCategoryLook } from "@/hooks/use-categories";
import { Skeleton } from "@/components/ui/skeleton";
import type { Transaction } from "@/lib/api";
import { formatMoney } from "@/lib/format";
import { isCounted } from "@/lib/statistics";
import { cn } from "@/lib/utils";

export function Ledger({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return <ul className={className}>{children}</ul>;
}

function SkeletonRow() {
  return (
    <li className="flex items-center gap-3 px-2 py-1.5">
      <Skeleton className="size-[34px] shrink-0 rounded-[10px]" />
      <span className="grid flex-1 gap-1.5">
        <Skeleton className="h-3.5 w-2/5" />
        <Skeleton className="h-3 w-1/4" />
      </span>
      <Skeleton className="h-4 w-20" />
    </li>
  );
}

/** Stand-in rows while the data loads, shaped like a {@link LedgerRow}. */
export function LedgerSkeleton({ rows }: { rows: number }) {
  return (
    <ul className="-mx-2" aria-busy="true">
      {Array.from({ length: rows }, (_, index) => (
        <SkeletonRow key={index} />
      ))}
    </ul>
  );
}

const FILL_DAYS = 4;
const ROWS_PER_DAY = 3;

/** Stand-in days for the list of a period: day headings with rows under them. */
export function LedgerFillSkeleton() {
  return (
    <ul aria-busy="true">
      {Array.from({ length: FILL_DAYS }, (_, day) => (
        <li key={day}>
          <div className="px-2 pt-3 pb-1">
            <Skeleton className="h-3 w-28" />
          </div>
          <ul>
            {Array.from({ length: ROWS_PER_DAY }, (_, row) => (
              <SkeletonRow key={row} />
            ))}
          </ul>
        </li>
      ))}
    </ul>
  );
}

/**
 * One day with its rows under a small heading: the date left and, when
 * given, what the day came to at the right.
 */
export function LedgerDay({ label, sum, children }: { label: string; sum?: number; children: ReactNode }) {
  return (
    <li>
      <div className="flex justify-between gap-3 px-2 pt-3 pb-1 text-[11px] font-bold tracking-[0.06em] text-faint uppercase">
        <span>{label}</span>
        {sum !== undefined && <span className="figures">{formatMoney(sum)}</span>}
      </div>
      <ul>{children}</ul>
    </li>
  );
}

/**
 * A booking in fixed columns, so categories and amounts line up down the
 * list: icon, name, category (130 px) and amount (100 px, right-aligned).
 * Money moved between own accounts is neither earned nor spent: its row is
 * dimmed and its amount stands without a sign. On phones the category
 * moves under the name.
 */
export function LedgerRow({
  transaction,
  title,
  cash = false,
  onSelect,
}: {
  transaction: Transaction;
  /** Replaces the counterparty, as for a transfer named by its accounts. */
  title?: string;
  /** An entry of the cash wallet; without a counterparty it is a count. */
  cash?: boolean;
  onSelect?: (transaction: Transaction) => void;
}) {
  const { t } = useTranslation();
  const look = useCategoryLook();
  const counted = isCounted(transaction);
  const category = look(transaction.category).label;
  const content = (
    <>
      <CategoryIcon category={transaction.category} className="[&_svg]:size-[18px]" />
      <span className="grid min-w-0 flex-1">
        <span className="truncate text-sm font-bold">
          {title ?? (transaction.counterparty || t(cash ? "cash.correction" : "transactions.no_counterparty"))}
        </span>
        <span className="truncate text-xs text-muted-foreground sm:hidden">{category}</span>
      </span>
      <span className="hidden w-[130px] shrink-0 items-center gap-2 text-xs whitespace-nowrap text-muted-foreground sm:flex">
        <span className="truncate">{category}</span>
        {cash && <Banknote className="size-3.5 shrink-0" aria-label={t("cash.title")} />}
        {transaction.receipt && (
          <span className="rounded-md bg-series-out/12 px-[7px] py-[3px] text-[11px] leading-none font-bold text-series-out">{t("receipts.badge")}</span>
        )}
        {Boolean(transaction.splits?.length) && <Split className="size-3.5 shrink-0" aria-label={t("transactions.split")} />}
      </span>
      {counted ? (
        <Amount value={transaction.amount} currency={transaction.currency} className="w-[100px] shrink-0 text-right text-[15px] font-extrabold" />
      ) : (
        <span className="figures w-[100px] shrink-0 text-right text-[15px] font-extrabold whitespace-nowrap text-muted-foreground">
          {formatMoney(Math.abs(transaction.amount), transaction.currency)}
        </span>
      )}
    </>
  );
  const rowClass = cn("flex w-full items-center gap-3 rounded-[10px] px-2 py-1.5 text-left", !counted && "opacity-75");
  return (
    <li>
      {onSelect ? (
        <button type="button" onClick={() => onSelect(transaction)} className={cn(rowClass, "hover:bg-raised")}>
          {content}
        </button>
      ) : (
        <div className={rowClass}>{content}</div>
      )}
    </li>
  );
}