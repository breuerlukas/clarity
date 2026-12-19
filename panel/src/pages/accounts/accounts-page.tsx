import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/notice";
import { ListPanelSkeleton } from "@/components/skeletons";
import { PageHeader, Panel, StatRow, StatTile } from "@/components/panel";
import { SyncButton } from "@/components/sync-button";
import { useCashWallet } from "@/hooks/use-cash";
import { useConnections } from "@/hooks/use-finances";
import { formatMoney } from "@/lib/format";
import { total } from "@/lib/overview";
import { ConnectionCard } from "@/pages/accounts/connection-card";
import { ConnectBankDialog } from "@/pages/accounts/connect-bank-dialog";
import { ManualAccountDialog } from "@/pages/accounts/manual-account-dialog";
import { CashCard } from "@/pages/accounts/cash-card";

/**
 * Every bank and the cash wallet as cards in one row, under what is for
 * everyday, what is saved and both together. Hidden accounts stay out of
 * the sums, as they do everywhere else.
 */
export function AccountsPage() {
  const { t } = useTranslation();
  const connections = useConnections({ withHidden: true });
  const cash = useCashWallet();
  const [connecting, setConnecting] = useState(false);
  const [adding, setAdding] = useState(false);
  const shown = (connections.data ?? []).flatMap((connection) => connection.accounts).filter((account) => !account.hidden);
  const everyday = total([...shown.filter((account) => account.spending).map((account) => account.balance ?? 0), cash.data?.balance ?? 0]);
  const savings = total(shown.filter((account) => !account.spending).map((account) => account.balance ?? 0));
  return (
    <div className="flex flex-col gap-4">
      <PageHeader title={t("accounts.title")} flush>
        <SyncButton connections={connections.data} />
        <Button variant="outline" onClick={() => setAdding(true)}>
          {t("accounts.manual_create")}
        </Button>
        <Button onClick={() => setConnecting(true)}>{t("accounts.connect")}</Button>
      </PageHeader>
      {connections.isError && <Notice>{t("common.error")}</Notice>}
      {connections.data && cash.data && (
        <StatRow>
          <StatTile label={t("overview.account_everyday")}>{formatMoney(everyday)}</StatTile>
          <StatTile label={t("overview.account_savings")}>{formatMoney(savings)}</StatTile>
          <StatTile label={t("overview.total")}>{formatMoney(total([everyday, savings]))}</StatTile>
        </StatRow>
      )}
      <div className="flex flex-wrap gap-4">
        {connections.isPending && (
          <>
            <ListPanelSkeleton rows={2} className="flex-[1_1_300px]" />
            <ListPanelSkeleton rows={2} className="flex-[1_1_300px]" />
          </>
        )}
        {connections.data?.length === 0 && (
          <Panel title={t("accounts.empty_title")} className="flex-[1_1_300px]">
            <p className="max-w-xl text-sm text-muted-foreground">{t("accounts.empty_text")}</p>
          </Panel>
        )}
        {connections.data?.map((connection) => (
          <ConnectionCard
            key={connection.id}
            connection={connection}
            onReconnect={() => setConnecting(true)}
          />
        ))}
        <CashCard />
      </div>
      <ConnectBankDialog open={connecting} onOpenChange={setConnecting} />
      <ManualAccountDialog open={adding} account={null} onClose={() => setAdding(false)} />
    </div>
  );
}