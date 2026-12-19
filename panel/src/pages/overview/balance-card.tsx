import { Link } from "react-router";
import { useTranslation } from "react-i18next";
import { BalanceChart } from "@/components/charts/balance-chart";
import type { Account, CashWallet, Transaction } from "@/lib/api";
import { formatMoney } from "@/lib/format";
import { total } from "@/lib/overview";
import { balanceHistory } from "@/lib/statistics";
import { cn } from "@/lib/utils";

const DAYS = 90;
const CHANGE_DAYS = 30;

/**
 * One card across the page in two halves: left everything on the accounts
 * as one number with the bank accounts' course over the last 90 days and
 * the change in 30; right each account with its balance and, as a
 * coloured word, whether it is everyday money or savings. Cash counts into the total but not into the
 * line: its entries never touched these balances.
 */
export function BalanceCard({
  accounts,
  cash,
  history,
  viewAll,
}: {
  accounts: Account[];
  cash?: CashWallet;
  history: Transaction[];
  viewAll: string;
}) {
  const { t } = useTranslation();
  const balance = total(accounts.map((account) => account.balance ?? 0));
  const banked = new Set(accounts.map((account) => account.id));
  const curve = balanceHistory(
    history.filter((transaction) => banked.has(transaction.account)),
    balance,
  ).slice(-DAYS);
  const reference = curve.length > CHANGE_DAYS ? curve[curve.length - 1 - CHANGE_DAYS] : null;
  const change = reference ? total([balance, -reference.balance]) : null;
  const everyday = total([...accounts.filter((account) => account.spending).map((account) => account.balance ?? 0), cash?.balance ?? 0]);
  const listed = [...accounts, ...(cash ? [{ id: "cash", name: t("cash.title"), spending: true, balance: cash.balance, currency: cash.currency }] : [])];
  return (
    <section className="grid min-w-0 gap-x-8 gap-y-5 rounded-[22px] border bg-card px-[22px] py-5 md:grid-cols-[minmax(0,1.9fr)_minmax(0,1fr)]">
      <div className="flex min-w-0 flex-col gap-3">
        <div className="flex items-end justify-between gap-3">
          <div className="grid gap-1">
            <h2 className="text-[15px] font-bold text-muted-foreground">{t("nav.accounts")}</h2>
            <span className="figures text-[26px] leading-none font-extrabold tracking-[-0.03em]">{formatMoney(total([balance, cash?.balance ?? 0]))}</span>
          </div>
          {change !== null && (
            <span className={cn("figures text-[13px] font-extrabold", change >= 0 ? "text-positive" : "text-negative")}>
              {formatMoney(change, "EUR", { signed: true })} {t("overview.in_days", { days: CHANGE_DAYS })}
            </span>
          )}
        </div>
        {curve.length > 1 ? (
          <BalanceChart data={curve} height={150} label={t("overview.balance_title")} />
        ) : (
          <p className="text-sm text-muted-foreground">{t("statistics.not_enough")}</p>
        )}
      </div>
      <div className="flex min-w-0 flex-col border-divider max-md:border-t max-md:pt-4 md:border-l md:pl-8">
        <ul className="divide-y divide-divider">
          {listed.map((account) => (
            <li key={account.id} className="flex items-center gap-3 py-2.5 first:pt-0">
              <span className="grid min-w-0 flex-1">
                <span className="truncate text-sm font-bold">{account.name}</span>
                <span className={cn("text-xs font-bold", account.spending ? "text-positive" : "text-series-out")}>
                  {t(account.spending ? "overview.account_everyday" : "overview.account_savings")}
                </span>
              </span>
              <span className="figures shrink-0 text-sm font-extrabold">{account.balance === null ? "—" : formatMoney(account.balance, account.currency)}</span>
            </li>
          ))}
        </ul>
        <div className="mt-auto flex flex-wrap items-baseline gap-x-5 gap-y-1 border-t border-divider pt-3 text-[13px] font-semibold text-muted-foreground">
          <span>
            {t("overview.account_everyday")} <span className="figures font-extrabold text-foreground">{formatMoney(everyday)}</span>
          </span>
          <Link to={viewAll} className="ml-auto font-bold text-brand-text hover:underline">
            {t("overview.all_accounts")}
          </Link>
        </div>
      </div>
    </section>
  );
}