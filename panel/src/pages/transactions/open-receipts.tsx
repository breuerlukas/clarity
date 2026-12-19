import { useTranslation } from "react-i18next";
import { useReceipts } from "@/hooks/use-cash";
import type { Receipt } from "@/lib/api";
import { formatMoney, formatShortDate } from "@/lib/format";
import { isoDate } from "@/lib/dates";
import { cn } from "@/lib/utils";

const dayOf = (receipt: Receipt) => receipt.date ?? isoDate(new Date(receipt.created_at));

/**
 * Receipts that were scanned but not yet assigned, as one small card with
 * the way to assign each; hidden while there are none.
 */
export function OpenReceipts({ onOpen }: { onOpen: (receipt: Receipt) => void }) {
  const { t } = useTranslation();
  const receipts = useReceipts();
  const open = receipts.data?.filter((receipt) => receipt.transaction === null) ?? [];
  if (open.length === 0) {
    return null;
  }
  return (
    <section className="grid rounded-[22px] border bg-card px-[22px] py-4">
      <h2 className="text-xs font-bold text-warning">{t("receipts.open", { count: open.length })}</h2>
      {open.map((receipt, index) => (
        <button
          key={receipt.id}
          type="button"
          onClick={() => onOpen(receipt)}
          className={cn("flex items-center gap-3 pt-0.5 text-left", index > 0 && "mt-2.5 border-t border-divider pt-2.5")}
        >
          <span className="grid min-w-0 flex-1 gap-0.5">
            <span className="truncate text-sm font-bold">{receipt.merchant || t("receipts.unknown_merchant")}</span>
            <span className="figures text-xs text-muted-foreground">
              {formatShortDate(dayOf(receipt))}
              {receipt.total !== null && `, ${formatMoney(receipt.total)}`}
            </span>
          </span>
          <span className="shrink-0 text-[13px] font-extrabold text-brand-text">{t("receipts.assign_action")}</span>
        </button>
      ))}
    </section>
  );
}