import { useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import { useTranslation } from "react-i18next";
import { ChevronDown, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/panel";
import { PeriodPicker } from "@/components/period-picker";
import { SelectMenu } from "@/components/select-menu";
import { Notice } from "@/components/notice";
import { Ledger, LedgerDay, LedgerRow, LedgerFillSkeleton } from "@/components/ledger";
import { useCashWallet } from "@/hooks/use-cash";
import { useConnections, useTransactionsBetween } from "@/hooks/use-finances";
import { usePeriodParam } from "@/hooks/use-period-param";
import { CashEntryDialog } from "@/pages/transactions/cash-entry-dialog";
import { CategoryDialog } from "@/pages/transactions/category-dialog";
import { CategorySelect } from "@/pages/transactions/category-select";
import { ExportButton } from "@/pages/transactions/export-button";
import { OpenReceipts } from "@/pages/transactions/open-receipts";
import { PeriodSummary } from "@/pages/transactions/period-summary";
import { ReceiptDialog } from "@/pages/transactions/receipt-dialog";
import type { Category, Receipt, Transaction } from "@/lib/api";
import { isoDate } from "@/lib/dates";
import { formatMoney } from "@/lib/format";
import { groupByWeek, ledgerSum, weekStart, type LedgerWeek } from "@/lib/ledger-weeks";
import { periodRange } from "@/lib/period";
import { mergeTransfers } from "@/lib/transfers";
import { cn } from "@/lib/utils";
import i18n from "@/locales/i18n";

/** By week with one of them open, or every booking at once. */
type View = "weeks" | "all";

/**
 * The bookings of a period by week and day, with search and category
 * filter above the list and the period's spending beside it, which stays
 * in view while the list scrolls. By default one week is open at a time,
 * the latest at first; the others are one line each with their count and
 * sum, so a month stays short. The view can be switched to every booking
 * at once, which the address remembers. A transfer between two own
 * accounts shows once, named by where it went.
 */
export function TransactionsPage() {
  const { t } = useTranslation();
  const [period, setPeriod] = usePeriodParam("month");
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Transaction | null>(null);
  const [cashEntry, setCashEntry] = useState<{ entry: Transaction | null } | null>(null);
  const [scanning, setScanning] = useState<{ receipt: Receipt | null } | null>(null);
  const wallet = useCashWallet();
  const connections = useConnections();
  const isCash = (transaction: Transaction) => transaction.account === wallet.data?.id;
  const open = (transaction: Transaction) =>
    isCash(transaction) ? setCashEntry({ entry: transaction }) : setSelected(transaction);
  const category = params.get("category") as Category | null;
  const { from, to } = periodRange(period);
  const transactions = useTransactionsBetween(from, to);
  const visible = useMemo(
    () => filter(transactions.data ?? [], query, category),
    [transactions.data, query, category],
  );
  const view: View = params.get("view") === "all" ? "all" : "weeks";
  const weeks = useMemo(() => groupByWeek(mergeTransfers(visible)), [visible]);
  // A new period or filter starts again with its latest week open.
  const filterKey = `${period.key}|${query}|${category ?? ""}`;
  const [opening, setOpening] = useState<{ key: string; week: string | null }>({ key: "", week: null });
  const openWeek = opening.key === filterKey ? opening.week : (weeks[0]?.from ?? null);
  const isOpen = (week: LedgerWeek) => view === "all" || week.from === openWeek;
  const toggle = (week: LedgerWeek) => setOpening({ key: filterKey, week: week.from === openWeek ? null : week.from });
  const accountName = (id: string) =>
    id === wallet.data?.id
      ? t("cash.title")
      : (connections.data?.flatMap((connection) => connection.accounts).find((account) => account.id === id)?.name ?? "");
  const setParam = (name: string, value: string | null) =>
    setParams((previous) => {
      const updated = new URLSearchParams(previous);
      if (value) {
        updated.set(name, value);
      } else {
        updated.delete(name);
      }
      return updated;
    });
  const setCategory = (next: Category | null) => setParam("category", next);
  return (
    <>
      <PageHeader title={t("transactions.title")}>
        <PeriodPicker compact period={period} kinds={["month", "quarter", "year", "rolling", "custom", "all"]} onChange={setPeriod} />
        <ExportButton transactions={visible} category={category} fileName={`clarity-${from}-${to}.csv`} />
        <Button variant="outline" className="px-3.5" onClick={() => setCashEntry({ entry: null })}>
          {t("cash.add_entry")}
        </Button>
        <Button onClick={() => setScanning({ receipt: null })}>{t("receipts.scan")}</Button>
      </PageHeader>
      <div className="flex flex-wrap items-start gap-4">
        <div className="flex min-w-0 flex-[2_1_560px] flex-col gap-4">
          <div className="flex flex-wrap gap-2">
            <label className="flex h-11 min-w-0 flex-[1_1_260px] items-center gap-2.5 rounded-[12px] border bg-card px-3.5 text-faint focus-within:border-primary">
              <span className="sr-only">{t("transactions.search")}</span>
              <Search className="size-4 shrink-0" aria-hidden="true" />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={t("transactions.search_placeholder")}
                className="min-w-0 flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-placeholder"
              />
            </label>
            <CategorySelect value={category} onChange={setCategory} />
            <SelectMenu<View>
              prefix={t("transactions.view")}
              value={view}
              options={[
                { value: "weeks", label: t("transactions.view_weeks") },
                { value: "all", label: t("transactions.view_all") },
              ]}
              onChange={(next) => setParam("view", next === "all" ? next : null)}
              className="shrink-0 bg-card"
            />
          </div>
          {transactions.data && (
            <span className="sr-only" aria-live="polite">
              {t("transactions.count", { count: visible.length })}
            </span>
          )}
          {transactions.isError && <Notice>{t("common.error")}</Notice>}
          <section className="flex min-w-0 flex-col rounded-[22px] border bg-card px-3.5 py-1.5">
            {transactions.data && visible.length === 0 && (
              <p className="px-2 py-4 text-sm text-muted-foreground">
                {query || category ? t("transactions.empty_filtered") : t("transactions.empty")}
              </p>
            )}
            {transactions.isPending && <LedgerFillSkeleton />}
            {weeks.map((week, index) => (
              <div key={week.from} className={cn(index > 0 && view === "weeks" && "border-t border-divider", view === "all" && "[contain-intrinsic-size:auto_420px] [content-visibility:auto]")}>
                {view === "weeks" && (
                  <button
                    type="button"
                    aria-expanded={isOpen(week)}
                    onClick={() => toggle(week)}
                    className="flex w-full items-center gap-2.5 rounded-[10px] px-2 py-3 text-left hover:bg-raised"
                  >
                    <ChevronDown className={cn("size-4 shrink-0 text-muted-foreground transition-transform", !isOpen(week) && "-rotate-90")} aria-hidden="true" />
                    <span className="text-sm font-extrabold">{weekLabel(week, t("transactions.this_week"))}</span>
                    <span className="text-xs text-muted-foreground">{t("transactions.count", { count: week.count })}</span>
                    <span className="figures ml-auto text-sm font-extrabold">{formatMoney(week.sum)}</span>
                  </button>
                )}
                {isOpen(week) && (
                  <Ledger className={cn(view === "weeks" && "pb-2")}>
                    {week.days.map(([day, entries]) => (
                      <LedgerDay key={day} label={dayLabel(day)} sum={entries.length > 1 ? ledgerSum(entries) : undefined}>
                        {entries.map(({ transaction, incoming }) => (
                          <LedgerRow
                            key={transaction.id}
                            transaction={transaction}
                            title={incoming && t("transactions.transfer_between", { from: accountName(transaction.account), to: accountName(incoming.account) })}
                            cash={isCash(transaction)}
                            onSelect={open}
                          />
                        ))}
                      </LedgerDay>
                    ))}
                  </Ledger>
                )}
              </div>
            ))}
          </section>
        </div>
        <div className="flex min-w-0 flex-[1_1_300px] flex-col gap-4 lg:sticky lg:top-6">
          <PeriodSummary transactions={transactions.data} period={period} category={category} onCategoryChange={setCategory} />
          <OpenReceipts onOpen={(receipt) => setScanning({ receipt })} />
        </div>
      </div>
      <CategoryDialog transaction={selected} onClose={() => setSelected(null)} />
      <CashEntryDialog
        open={cashEntry !== null}
        entry={cashEntry?.entry ?? null}
        onOpenChange={(isOpen) => !isOpen && setCashEntry(null)}
      />
      <ReceiptDialog
        open={scanning !== null}
        receipt={scanning?.receipt ?? null}
        onOpenChange={(isOpen) => !isOpen && setScanning(null)}
      />
    </>
  );
}

function filter(transactions: Transaction[], query: string, category: Category | null) {
  const needle = query.trim().toLocaleLowerCase();
  return transactions.filter(
    (transaction) =>
      (!category ||
        transaction.category === category ||
        Boolean(transaction.splits?.some((part) => part.category === category))) &&
      (!needle ||
        `${transaction.counterparty} ${transaction.description}`.toLocaleLowerCase().includes(needle)),
  );
}

/** "Diese Woche" for the running week, otherwise "7.–13. Dez.". */
function weekLabel(week: LedgerWeek, thisWeek: string): string {
  if (week.from === weekStart(isoDate(new Date()))) {
    return thisWeek;
  }
  return new Intl.DateTimeFormat(i18n.resolvedLanguage, { day: "numeric", month: "short" }).formatRange(new Date(`${week.from}T12:00:00`), new Date(`${week.to}T12:00:00`));
}

/** "Dienstag, 8. Dez." above a day's rows. */
function dayLabel(date: string): string {
  return new Intl.DateTimeFormat(i18n.resolvedLanguage, { weekday: "long", day: "numeric", month: "short" }).format(new Date(`${date}T12:00:00`));
}