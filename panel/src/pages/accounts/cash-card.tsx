import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Field } from "@/components/field";
import { Notice } from "@/components/notice";
import { Panel } from "@/components/panel";
import { useCashWallet, useRefreshCash } from "@/hooks/use-cash";
import { useSpace } from "@/hooks/use-space";
import { CashEntryDialog } from "@/pages/transactions/cash-entry-dialog";
import { api } from "@/lib/api";
import { formatDate, formatMoney } from "@/lib/format";

/**
 * The cash wallet as a card beside the banks, shaped like one of their
 * accounts: what should be in it, and in the footer a quick cash entry and
 * counting it to correct the balance. Cash is always everyday money.
 */
export function CashCard() {
  const { t } = useTranslation();
  const space = useSpace();
  const wallet = useCashWallet();
  const refresh = useRefreshCash();
  const [adding, setAdding] = useState(false);
  const [counted, setCounted] = useState<string | null>(null);
  const count = useMutation({
    mutationFn: () => api.countCash(space.id, Math.round(Number(counted!.replace(",", ".")) * 100) / 100),
    onSuccess: async () => {
      await refresh();
      setCounted(null);
    },
  });
  const submit = (event: FormEvent) => {
    event.preventDefault();
    count.mutate();
  };
  return (
    <Panel title={t("cash.title")} className="flex-[1_1_300px] gap-1.5">
      {wallet.data ? (
        <div className="flex items-center gap-2 py-2.5">
          <span className="grid min-w-0 flex-1">
            <span className="truncate text-sm font-bold">{t("cash.wallet")}</span>
            <span className="figures truncate text-xs text-muted-foreground">{t("cash.since", { date: formatDate(wallet.data.started_on) })}</span>
          </span>
          <span className="px-1.5 text-xs font-bold text-positive">{t("overview.account_everyday")}</span>
          <span className="figures w-[100px] shrink-0 text-right text-sm font-extrabold">{formatMoney(wallet.data.balance, wallet.data.currency)}</span>
        </div>
      ) : (
        <Skeleton className="my-2.5 h-9 w-full" />
      )}
      {wallet.isError && <Notice>{t("common.error")}</Notice>}
      {counted === null ? (
        <div className="mt-auto flex flex-wrap justify-end gap-2 border-t border-divider pt-3">
          <Button size="sm" variant="outline" disabled={!wallet.data} onClick={() => setCounted("")}>
            {t("cash.count")}
          </Button>
          <Button size="sm" onClick={() => setAdding(true)}>
            {t("cash.add_entry")}
          </Button>
        </div>
      ) : (
        <form onSubmit={submit} className="mt-auto grid gap-3 border-t border-divider pt-3">
          <Field
            label={t("cash.counted")}
            hint={t("cash.count_hint")}
            value={counted}
            onChange={(event) => setCounted(event.target.value)}
            inputMode="decimal"
            pattern="[0-9]+([.,][0-9]{1,2})?"
            required
            autoFocus
          />
          {count.isError && <Notice>{t("common.error")}</Notice>}
          <div className="flex justify-end gap-2">
            <Button type="button" size="sm" variant="outline" onClick={() => setCounted(null)}>
              {t("common.cancel")}
            </Button>
            <Button type="submit" size="sm" loading={count.isPending}>
              {t("common.save")}
            </Button>
          </div>
        </form>
      )}
      <CashEntryDialog open={adding} entry={null} onOpenChange={setAdding} />
    </Panel>
  );
}
