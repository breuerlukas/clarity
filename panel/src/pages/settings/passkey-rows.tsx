import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Fingerprint } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Notice } from "@/components/notice";
import { useSession } from "@/hooks/use-session";
import { api, ApiError, type Passkey } from "@/lib/api";
import { formatRelative } from "@/lib/format";
import { createPasskey, isCancelled, passkeysSupported, rememberPasskey } from "@/lib/passkey";
import { SettingRow } from "@/pages/settings/settings-card";

/**
 * Fingerprint login: the devices that hold a passkey, and adding this one.
 * Adding asks for the password first, so an open session alone is not
 * enough to plant a lasting way in.
 */
export function PasskeyRows() {
  const { t } = useTranslation();
  const passkeys = useQuery({ queryKey: ["passkeys"], queryFn: api.passkeys, select: (data) => data.passkeys });
  const [adding, setAdding] = useState(false);
  return (
    <>
      <SettingRow label={t("settings.passkey")} hint={t(passkeysSupported() ? "settings.passkey_hint" : "settings.passkey_unsupported")}>
        {!adding && (
          <Button variant="outline" disabled={!passkeysSupported()} onClick={() => setAdding(true)}>
            <Fingerprint />
            {t("settings.passkey_add")}
          </Button>
        )}
      </SettingRow>
      {adding && <AddPasskeyForm onDone={() => setAdding(false)} />}
      {passkeys.isError && <Notice className="py-4">{t("common.error")}</Notice>}
      {(passkeys.data?.length ?? 0) > 0 && (
        <ul className="divide-y divide-divider">
          {passkeys.data?.map((passkey) => <PasskeyRow key={passkey.id} passkey={passkey} />)}
        </ul>
      )}
    </>
  );
}

function AddPasskeyForm({ onDone }: { onDone: () => void }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const session = useSession();
  const [password, setPassword] = useState("");
  const add = useMutation({
    mutationFn: async () => api.createPasskey(await createPasskey(session.data?.name ?? "Clarity"), password),
    onSuccess: async () => {
      rememberPasskey(true);
      await queryClient.invalidateQueries({ queryKey: ["passkeys"] });
      onDone();
    },
  });
  const submit = (event: FormEvent) => {
    event.preventDefault();
    add.mutate();
  };
  const errorCode = add.error instanceof ApiError ? add.error.code : undefined;
  return (
    <form onSubmit={submit} className="grid gap-3 py-4">
      <label className="grid gap-1.5 text-xs font-bold text-label">
        {t("settings.passkey_password")}
        <Input
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          autoComplete="current-password"
          maxLength={256}
          autoFocus
          required
        />
      </label>
      {add.isError && !isCancelled(add.error) && (
        <Notice>{t(`settings.passkey_errors.${errorCode}`, { defaultValue: t("common.error") })}</Notice>
      )}
      <div className="flex flex-wrap justify-end gap-2">
        <Button type="button" variant="outline" onClick={onDone}>
          {t("common.cancel")}
        </Button>
        <Button type="submit" loading={add.isPending} disabled={!password}>
          <Fingerprint />
          {t("settings.passkey_confirm")}
        </Button>
      </div>
    </form>
  );
}

function PasskeyRow({ passkey }: { passkey: Passkey }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const remove = useMutation({
    mutationFn: () => api.deletePasskey(passkey.id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["passkeys"] }),
  });
  const device =
    [passkey.browser, passkey.platform].filter(Boolean).join(t("settings.session_on")) ||
    t("settings.session_unknown");
  return (
    <li className="flex flex-wrap items-center gap-3 py-3.5">
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-raised text-muted-foreground">
        <Fingerprint className="size-[18px]" aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <b className="block text-[15px]">{device}</b>
        <span className="block text-xs text-muted-foreground">
          {t("settings.passkey_added", { time: formatRelative(passkey.created_at) })}
        </span>
      </span>
      <Button variant="ghost" size="sm" disabled={remove.isPending} onClick={() => remove.mutate()}>
        {t("settings.passkey_remove")}
      </Button>
    </li>
  );
}