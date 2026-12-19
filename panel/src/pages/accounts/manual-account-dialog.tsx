import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Field } from "@/components/field";
import { Notice } from "@/components/notice";
import { Segmented } from "@/components/segmented";
import { useSpace } from "@/hooks/use-space";
import { api, ApiError, type Account } from "@/lib/api";

/**
 * An account kept by hand, for money no bank connection reads. Without an
 * account it creates one: where it is held, its name, its balance and
 * whether it is everyday money. With one it only changes the balance,
 * which is all that ever changes about it.
 */
export function ManualAccountDialog({
  open,
  account,
  business = false,
  onClose,
}: {
  open: boolean;
  account: Account | null;
  /** Business accounts never count as spending money, so there is no kind. */
  business?: boolean;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      {open && (
        <DialogContent closeLabel={t("common.cancel")}>
          <ManualAccountForm key={account?.id ?? "new"} account={account} business={business} onClose={onClose} />
        </DialogContent>
      )}
    </Dialog>
  );
}

function ManualAccountForm({ account, business, onClose }: { account: Account | null; business: boolean; onClose: () => void }) {
  const { t } = useTranslation();
  const space = useSpace();
  const queryClient = useQueryClient();
  const [bank, setBank] = useState("");
  const [name, setName] = useState("");
  const [balance, setBalance] = useState(account?.balance == null ? "" : String(account.balance));
  const [spending, setSpending] = useState(!business);
  const amount = Number(balance.replace(",", "."));
  const save = useMutation({
    mutationFn: () =>
      account
        ? api.changeManualBalance(account.id, amount)
        : api.createManualAccount(space.id, { bank: bank.trim(), name: name.trim(), balance: amount, spending }),
    onSuccess: async () => {
      await queryClient.invalidateQueries();
      onClose();
    },
  });
  const submit = (event: FormEvent) => {
    event.preventDefault();
    save.mutate();
  };
  return (
    <form onSubmit={submit} className="grid gap-4">
      <div className="grid gap-2">
        <DialogTitle>{account ? t("accounts.manual_balance_title", { account: account.name }) : t("accounts.manual_title")}</DialogTitle>
        {!account && <DialogDescription>{t("accounts.manual_hint")}</DialogDescription>}
      </div>
      {!account && (
        <>
          <Field label={t("accounts.manual_bank")} value={bank} onChange={(event) => setBank(event.target.value)} maxLength={60} placeholder={t("accounts.manual_bank_placeholder")} required autoFocus />
          <Field label={t("accounts.manual_name")} value={name} onChange={(event) => setName(event.target.value)} maxLength={60} placeholder={t("accounts.manual_name_placeholder")} required />
        </>
      )}
      <Field
        label={t("accounts.manual_balance")}
        value={balance}
        onChange={(event) => setBalance(event.target.value)}
        inputMode="decimal"
        pattern="-?[0-9]+([.,][0-9]{1,2})?"
        placeholder="0,00"
        required
        autoFocus={Boolean(account)}
        className="figures"
      />
      {!account && !business && (
        <Segmented<"everyday" | "savings">
          label={t("accounts.spending")}
          value={spending ? "everyday" : "savings"}
          options={[
            { value: "everyday", label: t("overview.account_everyday") },
            { value: "savings", label: t("overview.account_savings") },
          ]}
          onChange={(value) => setSpending(value === "everyday")}
        />
      )}
      {save.error && <Notice>{t(`accounts.errors.${save.error instanceof ApiError ? save.error.code : ""}`, { defaultValue: t("common.error") })}</Notice>}
      <div className="flex flex-wrap justify-end gap-2">
        <Button type="button" variant="outline" onClick={onClose}>
          {t("common.cancel")}
        </Button>
        <Button type="submit" loading={save.isPending} disabled={balance === "" || !Number.isFinite(amount)}>
          {t("common.save")}
        </Button>
      </div>
    </form>
  );
}