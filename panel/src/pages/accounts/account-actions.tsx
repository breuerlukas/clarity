import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowRightLeft, ChevronDown, Ellipsis, Eye, EyeOff } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Notice } from "@/components/notice";
import { useSpace, useSpaceName, useSpaces } from "@/hooks/use-space";
import { api, type Account } from "@/lib/api";
import { spaceIcon } from "@/lib/space-icons";
import { cn } from "@/lib/utils";

/**
 * Everything that can be done with one account, behind the word for its
 * kind: everyday accounts (green) count towards the room until payday,
 * savings (blue) don't; hiding it from every view but this page; moving it
 * to another space. Business accounts have no kind, so their menu opens
 * from three dots. The new kind shows right away while it is saved.
 */
export function AccountMenu({ account, business }: { account: Account; business: boolean }) {
  const { t } = useTranslation();
  const space = useSpace();
  const spaces = useSpaces();
  const queryClient = useQueryClient();
  const [moving, setMoving] = useState(false);
  const kind = useMutation({
    mutationFn: (spending: boolean) => api.markSpending(account.id, spending),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["connections"] }),
  });
  const hide = useMutation({
    mutationFn: () => api.hideAccount(account.id, !account.hidden),
    onSuccess: () => queryClient.invalidateQueries(),
  });
  const everyday = kind.isPending ? kind.variables : account.spending;
  const chooses = !business && !account.hidden;
  const movable = (spaces.data?.filter((entry) => entry.id !== space.id) ?? []).length > 0;
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label={chooses ? t("accounts.spending") : t("accounts.actions", { account: account.name })}
          className={cn(
            "inline-flex h-7 shrink-0 items-center gap-1 rounded-md px-1.5 text-xs font-bold",
            !chooses ? "text-muted-foreground" : everyday ? "text-positive" : "text-series-out",
          )}
        >
          {account.hidden ? t("accounts.hidden") : business ? <Ellipsis className="size-4" aria-hidden /> : t(everyday ? "overview.account_everyday" : "overview.account_savings")}
          {!business && <ChevronDown className="size-3" aria-hidden />}
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-44 rounded-2xl">
          {chooses && (
            <>
              <DropdownMenuRadioGroup value={everyday ? "everyday" : "savings"} onValueChange={(value) => kind.mutate(value === "everyday")}>
                <DropdownMenuRadioItem value="everyday">{t("overview.account_everyday")}</DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="savings">{t("overview.account_savings")}</DropdownMenuRadioItem>
              </DropdownMenuRadioGroup>
              <DropdownMenuSeparator />
            </>
          )}
          <DropdownMenuItem disabled={hide.isPending} onClick={() => hide.mutate()}>
            {account.hidden ? <Eye /> : <EyeOff />}
            {t(account.hidden ? "accounts.show" : "accounts.hide")}
          </DropdownMenuItem>
          {movable && (
            <DropdownMenuItem onClick={() => setMoving(true)}>
              <ArrowRightLeft />
              {t("accounts.move")}
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      <MoveAccountDialog account={account} open={moving} onOpenChange={setMoving} />
    </>
  );
}

/**
 * Moves one account to another space. Its transactions, fixed costs and
 * statistics follow it; the bank connection stays where it was.
 */
function MoveAccountDialog({ account, open, onOpenChange }: { account: Account; open: boolean; onOpenChange: (open: boolean) => void }) {
  const { t } = useTranslation();
  const space = useSpace();
  const spaces = useSpaces();
  const nameOf = useSpaceName();
  const queryClient = useQueryClient();
  const move = useMutation({
    mutationFn: (target: string) => api.moveAccount(account.id, target),
    onSuccess: async () => {
      await queryClient.invalidateQueries();
      onOpenChange(false);
    },
  });
  const targets = spaces.data?.filter((entry) => entry.id !== space.id) ?? [];
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent closeLabel={t("common.cancel")}>
        <div className="grid gap-2">
          <DialogTitle>{t("accounts.move_title", { account: account.name })}</DialogTitle>
          <DialogDescription>{t("accounts.move_hint")}</DialogDescription>
        </div>
        <ul className="grid gap-1">
          {targets.map((target) => {
            const Icon = spaceIcon(target.icon);
            return (
              <li key={target.id}>
                <button
                  type="button"
                  disabled={move.isPending}
                  onClick={() => move.mutate(target.id)}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-raised disabled:opacity-50"
                >
                  <Icon className="size-4 text-muted-foreground" aria-hidden />
                  <span className="font-medium">{nameOf(target)}</span>
                </button>
              </li>
            );
          })}
        </ul>
        {move.isError && <Notice>{t("common.error")}</Notice>}
      </DialogContent>
    </Dialog>
  );
}