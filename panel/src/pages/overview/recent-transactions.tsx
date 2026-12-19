import { useTranslation } from "react-i18next";
import { Amount } from "@/components/amount";
import { CategoryIcon } from "@/components/category-icon";
import { LedgerSkeleton } from "@/components/ledger";
import { CardHeading } from "@/components/panel";
import { useCategoryLook } from "@/hooks/use-categories";
import { useSpacePath } from "@/hooks/use-space";
import type { Transaction } from "@/lib/api";
import { formatRecentDay } from "@/lib/format";
import { isCounted } from "@/lib/statistics";
import { cn } from "@/lib/utils";

const VISIBLE = 4;

/**
 * The latest bookings in fixed columns, so dates and amounts line up:
 * icon, name over category, date, amount.
 */
export function RecentTransactions({ transactions }: { transactions?: Transaction[] }) {
  const { t } = useTranslation();
  const path = useSpacePath();
  const look = useCategoryLook();
  return (
    <section className="flex min-w-0 flex-[2_1_520px] flex-col rounded-[22px] border bg-card px-[22px] py-5">
      <div className="mb-1.5">
        <CardHeading title={t("overview.recent")} viewAll={path("/transactions")} />
      </div>
      {transactions?.length === 0 && <p className="text-sm text-muted-foreground">{t("transactions.empty")}</p>}
      {!transactions && <LedgerSkeleton rows={VISIBLE} />}
      {transactions?.slice(0, VISIBLE).map((transaction, index) => (
        <div key={transaction.id} className={cn("flex items-center gap-3 py-2", index > 0 && "border-t border-divider")}>
          <CategoryIcon category={transaction.category} />
          <span className="grid min-w-0 flex-1">
            <span className="truncate text-sm font-bold">{transaction.counterparty || t("transactions.no_counterparty")}</span>
            <span className="truncate text-xs text-muted-foreground">{look(transaction.category).label}</span>
          </span>
          <span className="figures w-[70px] shrink-0 text-right text-xs text-muted-foreground first-letter:uppercase">{formatRecentDay(transaction.date)}</span>
          <Amount value={transaction.amount} currency={transaction.currency} className={cn("w-[100px] shrink-0 text-right text-sm font-extrabold", !isCounted(transaction) && "text-muted-foreground")} />
        </div>
      ))}
    </section>
  );
}