import { useTranslation } from "react-i18next";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { api, type Connection } from "@/lib/api";
import { formatRelative } from "@/lib/format";

/**
 * When the accounts were last read, and a button to read them now. Every
 * account is read either way; the connections only decide what it shows.
 * `compact` leaves only the icon, with the same words for screen readers.
 */
export function SyncButton({ connections, compact = false }: { connections?: Connection[]; compact?: boolean }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const synchronize = useMutation({
    mutationFn: api.synchronize,
    onSuccess: () => queryClient.invalidateQueries(),
  });
  const lastSynced = Math.max(
    0,
    ...(connections ?? []).flatMap((connection) =>
      connection.accounts.map((account) => account.last_synced_at),
    ),
  );
  if (!connections?.length) {
    return null;
  }
  const label = synchronize.isPending ? t("accounts.syncing") : t("accounts.sync");
  const status =
    synchronize.data?.started === false
      ? t("accounts.sync_busy")
      : lastSynced > 0
        ? t("accounts.last_synced", { time: formatRelative(lastSynced) })
        : t("accounts.never_synced");
  if (compact) {
    return (
      <Button variant="outline" size="icon" onClick={() => synchronize.mutate()} disabled={synchronize.isPending} aria-label={label} title={status}>
        <RotateCw className={synchronize.isPending ? "animate-spin" : ""} />
      </Button>
    );
  }
  return (
    <div className="flex items-center gap-2">
      <span className="text-xs text-muted-foreground max-sm:sr-only" aria-live="polite">
        {status}
      </span>
      <Button variant="outline" onClick={() => synchronize.mutate()} disabled={synchronize.isPending}>
        {label}
      </Button>
    </div>
  );
}