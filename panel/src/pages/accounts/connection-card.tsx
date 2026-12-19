import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { ConfirmDelete } from "@/components/confirm-delete";
import { Notice } from "@/components/notice";
import { AccountMenu } from "@/pages/accounts/account-actions";
import { ManualAccountDialog } from "@/pages/accounts/manual-account-dialog";
import { Panel } from "@/components/panel";
import { api, type Account, type Connection } from "@/lib/api";
import { formatDate, formatMoney, maskIban } from "@/lib/format";
import { cn } from "@/lib/utils";

const DAY = 24 * 60 * 60 * 1000;
const WARNING_DAYS = 14;

/**
 * One bank with its accounts. The header says how long the bank's consent
 * lasts, in orange in its last two weeks; each account is one line with
 * its kind as a coloured word that opens what can be done with it; the
 * footer holds what can be done with the connection. Business accounts
 * never count towards the owner's spending money, so they have no kind.
 * An account kept by hand has no consent; its footer changes the balance.
 */
export function ConnectionCard({
  connection,
  onReconnect,
  business = false,
}: {
  connection: Connection;
  onReconnect: () => void;
  business?: boolean;
}) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const remove = useMutation({
    mutationFn: () => api.removeConnection(connection.id),
    onSuccess: () => queryClient.invalidateQueries(),
  });
  const [now] = useState(Date.now);
  const [changing, setChanging] = useState(false);
  const manual = Boolean(connection.manual);
  const daysLeft = Math.ceil((connection.valid_until - now) / DAY);
  return (
    <Panel title={connection.bank_name} aside={manual ? t("accounts.manual") : <AccessStatus daysLeft={daysLeft} validUntil={connection.valid_until} />} className="flex-[1_1_300px] gap-1.5">
      <ul className="divide-y divide-divider">
        {connection.accounts.map((account) => (
          <AccountRow key={account.id} account={account} business={business} />
        ))}
      </ul>
      <div className="mt-auto flex flex-wrap items-center justify-end gap-2 border-t border-divider pt-3">
        <ConfirmDelete
          label={t("accounts.remove_title", { bank: connection.bank_name })}
          name={connection.bank_name}
          consequence={t(manual ? "accounts.manual_remove_text" : "accounts.remove_text")}
          pending={remove.isPending}
          error={remove.error}
          errors="accounts"
          onConfirm={() => remove.mutate()}
          trigger={(open) => (
            <Button size="sm" variant="outline" onClick={open}>
              {t(manual ? "accounts.manual_remove" : "accounts.remove")}
            </Button>
          )}
        />
        {manual && (
          <Button size="sm" onClick={() => setChanging(true)}>
            {t("accounts.manual_change")}
          </Button>
        )}
        {!manual && daysLeft <= WARNING_DAYS && (
          <Button size="sm" onClick={onReconnect}>
            {t("accounts.renew")}
          </Button>
        )}
      </div>
      {manual && <ManualAccountDialog open={changing} account={connection.accounts[0] ?? null} business={business} onClose={() => setChanging(false)} />}
    </Panel>
  );
}

/** Quiet while the consent lasts, orange in its last two weeks, red after. */
function AccessStatus({ daysLeft, validUntil }: { daysLeft: number; validUntil: number }) {
  const { t } = useTranslation();
  if (daysLeft > WARNING_DAYS) {
    return <span className="figures">{t("accounts.valid_short", { date: formatDate(validUntil) })}</span>;
  }
  return (
    <span className={cn("figures font-bold", daysLeft <= 0 ? "text-negative" : "text-warning")}>
      {daysLeft <= 0 ? t("accounts.expired") : t("accounts.expiring", { count: daysLeft })}
    </span>
  );
}

/** Name over the masked IBAN, the kind, and the balance in a fixed column. */
function AccountRow({ account, business }: { account: Account; business: boolean }) {
  const { t } = useTranslation();
  return (
    <li className="grid gap-2 py-2.5">
      <div className="flex items-center gap-2">
        <span className={cn("grid min-w-0 flex-1", account.hidden && "opacity-55")}>
          <span className="truncate text-sm font-bold">{account.name}</span>
          {account.iban && <span className="figures truncate text-xs text-muted-foreground">{maskIban(account.iban)}</span>}
        </span>
        <AccountMenu account={account} business={business} />
        <span className={cn("figures w-[100px] shrink-0 text-right text-sm font-extrabold", account.hidden && "opacity-55")}>
          {account.balance === null ? "—" : formatMoney(account.balance, account.currency)}
        </span>
      </div>
      {account.sync_failure && (
        <Notice className="text-xs">
          {account.sync_failure === "consent"
            ? t("accounts.failure_consent")
            : t("accounts.failure_other", { reason: account.sync_failure })}
        </Notice>
      )}
    </li>
  );
}