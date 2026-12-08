import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Field } from "@/components/field";
import { ConfirmDelete } from "@/components/confirm-delete";
import { Notice } from "@/components/notice";
import { useSpace } from "@/hooks/use-space";
import { api, ApiError, type InvestmentDraft, type InvestmentPosition } from "@/lib/api";

/**
 * Creates or changes a position: name, optional ISIN, units, the average
 * buy price and today's price per unit, as the broker app shows them.
 */
export function PositionDialog({
  open,
  position,
  onClose,
}: {
  open: boolean;
  position: InvestmentPosition | null;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      {open && (
        <DialogContent closeLabel={t("common.cancel")}>
          <PositionForm key={position?.id ?? "new"} position={position} onClose={onClose} />
        </DialogContent>
      )}
    </Dialog>
  );
}

const numberText = (value: number | undefined) => (value === undefined ? "" : String(value));

function PositionForm({ position, onClose }: { position: InvestmentPosition | null; onClose: () => void }) {
  const { t } = useTranslation();
  const space = useSpace();
  const queryClient = useQueryClient();
  const [name, setName] = useState(position?.name ?? "");
  const [isin, setIsin] = useState(position?.isin ?? "");
  const [quantity, setQuantity] = useState(numberText(position?.quantity));
  const [buyPrice, setBuyPrice] = useState(numberText(position?.buy_price));
  const [price, setPrice] = useState(numberText(position?.price));
  const draft: InvestmentDraft = {
    name: name.trim(),
    isin: isin.trim().toUpperCase(),
    quantity: Number(quantity),
    buy_price: Number(buyPrice),
    price: Number(price),
  };
  const done = async () => {
    await queryClient.invalidateQueries({ queryKey: ["investments"] });
    onClose();
  };
  const save = useMutation({
    mutationFn: () => (position ? api.updateInvestment(position.id, draft) : api.createInvestment(space.id, draft)),
    onSuccess: done,
  });
  const remove = useMutation({ mutationFn: () => api.deleteInvestment(position!.id), onSuccess: done });
  const submit = (event: FormEvent) => {
    event.preventDefault();
    save.mutate();
  };
  const error = save.error ?? remove.error;
  return (
    <form onSubmit={submit} className="grid gap-4">
      <DialogTitle>{t(position ? "investments.edit" : "investments.create")}</DialogTitle>
      <Field label={t("investments.name")} value={name} onChange={(event) => setName(event.target.value)} maxLength={80} placeholder={t("investments.name_placeholder")} required />
      <Field label={t("investments.isin")} value={isin} onChange={(event) => setIsin(event.target.value.toUpperCase())} maxLength={12} placeholder="IE00B4L5Y983" hint={t("investments.isin_hint")} spellCheck={false} className="figures" />
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label={t("investments.quantity")} type="number" inputMode="decimal" min="0.000001" step="any" value={quantity} onChange={(event) => setQuantity(event.target.value)} required />
        <Field label={t("investments.buy_price")} type="number" inputMode="decimal" min="0" step="any" value={buyPrice} onChange={(event) => setBuyPrice(event.target.value)} required />
        <Field label={t("investments.price")} type="number" inputMode="decimal" min="0" step="any" value={price} onChange={(event) => setPrice(event.target.value)} required />
      </div>
      {error && <Notice>{t(`investments.errors.${error instanceof ApiError ? error.code : ""}`, { defaultValue: t("common.error") })}</Notice>}
      <div className="flex flex-wrap items-center justify-end gap-2">
        {position && (
          <ConfirmDelete
            label={t("investments.delete")}
            name={position.name}
            consequence={t("investments.delete_consequence")}
            pending={remove.isPending}
            error={remove.error}
            errors="investments"
            onConfirm={() => remove.mutate()}
          />
        )}
        <Button type="button" variant="outline" onClick={onClose}>
          {t("common.cancel")}
        </Button>
        <Button type="submit" loading={save.isPending} disabled={!draft.name || !(draft.quantity > 0) || quantity === "" || buyPrice === "" || price === ""}>
          {t("common.save")}
        </Button>
      </div>
    </form>
  );
}