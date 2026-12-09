import { useEffect, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import type { TFunction } from "i18next";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link2, RefreshCw, Smartphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Field } from "@/components/field";
import { Notice } from "@/components/notice";
import { useSpace } from "@/hooks/use-space";
import { api, ApiError, type TradeRepublicLink } from "@/lib/api";
import { formatRelative } from "@/lib/format";

const errorKey = (error: unknown) =>
  `investments.trade_republic.errors.${error instanceof ApiError ? error.code : ""}`;

/**
 * The depot's link to Trade Republic in the page header: its state, reading
 * now and logging in again once Trade Republic ended the session.
 */
export function TradeRepublicLinkStatus() {
  const { t } = useTranslation();
  const space = useSpace();
  const queryClient = useQueryClient();
  const [loggingIn, setLoggingIn] = useState(false);
  const link = useQuery({ queryKey: ["trade-republic", space.id], queryFn: () => api.tradeRepublic(space.id) });
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["trade-republic"] }).then(() => queryClient.invalidateQueries({ queryKey: ["investments"] }));
  const sync = useMutation({ mutationFn: () => api.syncTradeRepublic(space.id), onSuccess: refresh });
  const current = link.data?.link;
  return (
    <>
      {current?.status === "CONNECTED" ? (
        <Button variant="outline" loading={sync.isPending} onClick={() => sync.mutate()} title={t("investments.trade_republic.sync")}>
          <RefreshCw />
          {statusText(t, current)}
        </Button>
      ) : (
        <Button variant="outline" onClick={() => setLoggingIn(true)}>
          <Link2 />
          {current ? statusText(t, current) : t("investments.trade_republic.link")}
        </Button>
      )}
      <Dialog open={loggingIn} onOpenChange={(open) => !open && setLoggingIn(false)}>
        {loggingIn && (
          <DialogContent closeLabel={t("common.cancel")}>
            <LoginForm onDone={() => refresh().then(() => setLoggingIn(false))} />
          </DialogContent>
        )}
      </Dialog>
    </>
  );
}

function statusText(t: TFunction, link: TradeRepublicLink) {
  if (link.status === "EXPIRED") {
    return t("investments.trade_republic.expired");
  }
  if (link.status === "PENDING") {
    return t("investments.trade_republic.pending");
  }
  if (link.last_error) {
    return t(`investments.trade_republic.reasons.${link.last_error}`);
  }
  return link.synced_at ? t("investments.trade_republic.linked", { time: formatRelative(link.synced_at) }) : t("investments.trade_republic.never");
}

/**
 * Phone and PIN start the login; then the owner confirms in the app, which
 * the form notices by asking every two seconds, or types the app's code
 * when Trade Republic asks for one.
 */
function LoginForm({ onDone }: { onDone: () => void }) {
  const { t } = useTranslation();
  const space = useSpace();
  const [phone, setPhone] = useState("");
  const [pin, setPin] = useState("");
  const [code, setCode] = useState("");
  const [action, setAction] = useState<string | null>(null);
  const start = useMutation({
    mutationFn: () => api.startTradeRepublicLogin(space.id, phone.replace(/\s/g, ""), pin),
    onSuccess: () => setAction("APP_CONFIRMATION"),
  });
  const confirm = useMutation({
    mutationFn: (typed: string) => api.confirmTradeRepublic(space.id, typed),
    onSuccess: ({ link }) => (link.required_action ? setAction(link.required_action) : onDone()),
  });
  const waitsForApp = action !== null && action !== "AUTHENTICATOR_VERIFICATION" && !confirm.isError;
  useEffect(() => {
    if (!waitsForApp) {
      return;
    }
    const timer = setInterval(() => confirm.mutate(""), 2000);
    return () => clearInterval(timer);
  }, [waitsForApp]); // eslint-disable-line react-hooks/exhaustive-deps
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (action === null) {
      start.mutate();
    } else {
      confirm.mutate(code.trim());
    }
  };
  const error = start.error ?? confirm.error;
  return (
    <form onSubmit={submit} className="grid gap-4">
      <DialogTitle>{t("investments.trade_republic.title")}</DialogTitle>
      <p className="text-sm text-muted-foreground">{t("investments.trade_republic.unofficial")}</p>
      {action === null ? (
        <>
          <Field label={t("investments.trade_republic.phone")} hint={t("investments.trade_republic.phone_hint")} type="tel" autoComplete="tel" value={phone} onChange={(event) => setPhone(event.target.value)} required />
          <Field label={t("investments.trade_republic.pin")} hint={t("investments.trade_republic.pin_hint")} type="password" inputMode="numeric" autoComplete="off" maxLength={4} pattern="[0-9]{4}" value={pin} onChange={(event) => setPin(event.target.value)} required />
        </>
      ) : action === "AUTHENTICATOR_VERIFICATION" ? (
        <Field label={t("investments.trade_republic.code")} inputMode="numeric" autoComplete="one-time-code" value={code} onChange={(event) => setCode(event.target.value)} required />
      ) : (
        <AwaitingApp />
      )}
      {error && <Notice>{t(errorKey(error), { defaultValue: t("common.error") })}</Notice>}
      <div className="flex justify-end gap-2">
        {(action === null || action === "AUTHENTICATOR_VERIFICATION") && (
          <Button type="submit" loading={start.isPending || confirm.isPending}>
            {t(action === null ? "investments.trade_republic.start" : "investments.trade_republic.confirm")}
          </Button>
        )}
      </div>
    </form>
  );
}

/** A phone with a calm pulse while the owner confirms in the app. */
function AwaitingApp() {
  const { t } = useTranslation();
  return (
    <div className="grid justify-items-center gap-4 py-6 text-center" role="status">
      <div className="relative grid size-20 place-items-center">
        <span className="absolute inset-0 animate-ping rounded-full bg-primary/15 [animation-duration:2s] motion-reduce:animate-none" />
        <span className="relative grid size-16 place-items-center rounded-full bg-primary/10 text-primary">
          <Smartphone className="size-7" />
        </span>
      </div>
      <div className="grid gap-1">
        <p className="font-medium">{t("investments.trade_republic.waiting")}</p>
        <p className="text-sm text-muted-foreground">{t("investments.trade_republic.waiting_hint")}</p>
      </div>
    </div>
  );
}