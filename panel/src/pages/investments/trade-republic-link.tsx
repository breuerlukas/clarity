import { useEffect, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import type { TFunction } from "i18next";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { RefreshCw, Smartphone } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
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
          {statusText(t, current)}
        </Button>
      ) : (
        <Button variant="outline" onClick={() => setLoggingIn(true)}>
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
 * The login starts with a QR code the owner scans with the phone, or with
 * phone and PIN when they prefer; then the owner confirms in the app, which
 * the form notices by asking every two seconds, or types the app's code
 * when Trade Republic asks for one. Trade Republic renews the QR code while
 * it waits, so the latest one asked for wins. A phone cannot scan its own
 * screen, so narrow screens start with phone and PIN.
 */
function LoginForm({ onDone }: { onDone: () => void }) {
  const { t } = useTranslation();
  const space = useSpace();
  const [phone, setPhone] = useState("");
  const [pin, setPin] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<string | null>(null);
  const [renewedQr, setRenewedQr] = useState("");
  const [usesPin, setUsesPin] = useState(() => window.matchMedia("(max-width: 639px)").matches);
  const qr = useQuery({
    queryKey: ["trade-republic-qr", space.id],
    queryFn: () => api.startTradeRepublicQr(space.id),
    enabled: !usesPin,
    staleTime: Infinity,
    gcTime: 0,
    retry: false,
  });
  const scanStep = usesPin ? null : "QR_SCAN";
  const action = step === "QR_SCAN" ? scanStep : (step ?? (qr.data ? scanStep : null));
  const start = useMutation({
    mutationFn: () => api.startTradeRepublicLogin(space.id, phone.replace(/\s/g, ""), pin),
    onSuccess: () => setStep("APP_CONFIRMATION"),
  });
  const confirm = useMutation({
    mutationFn: (typed: string) => api.confirmTradeRepublic(space.id, typed),
    onSuccess: ({ link }) => {
      if (!link.required_action) {
        return onDone();
      }
      setStep(link.required_action);
      setRenewedQr((shown) => link.qr_payload || shown);
    },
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
  const error = start.error ?? confirm.error ?? (usesPin ? null : qr.error);
  const usePin = () => {
    confirm.reset();
    setUsesPin(true);
  };
  const renewQr = () => {
    confirm.reset();
    setStep(null);
    setRenewedQr("");
    void qr.refetch();
  };
  return (
    <form onSubmit={submit} className="grid gap-4">
      <DialogTitle>{t("investments.trade_republic.title")}</DialogTitle>
      <p className="text-sm text-muted-foreground">{t("investments.trade_republic.unofficial")}</p>
      {action === "QR_SCAN" || (action === null && !usesPin) ? (
        <ScanCode payload={qr.isFetching ? "" : renewedQr || qr.data?.qr_payload || ""} failed={error !== null} onRenew={renewQr} onUsePin={usePin} />
      ) : action === null ? (
        <>
          <Field label={t("investments.trade_republic.phone")} hint={t("investments.trade_republic.phone_hint")} type="tel" autoComplete="tel" value={phone} onChange={(event) => setPhone(event.target.value)} required />
          <Field label={t("investments.trade_republic.pin")} hint={t("investments.trade_republic.pin_hint")} type="password" inputMode="numeric" autoComplete="off" maxLength={4} pattern="[0-9]{4}" value={pin} onChange={(event) => setPin(event.target.value)} required />
          <Button type="button" variant="link" className="hidden h-auto justify-self-start p-0 sm:inline-flex" onClick={() => setUsesPin(false)}>
            {t("investments.trade_republic.use_qr")}
          </Button>
        </>
      ) : action === "AUTHENTICATOR_VERIFICATION" ? (
        <Field label={t("investments.trade_republic.code")} inputMode="numeric" autoComplete="one-time-code" value={code} onChange={(event) => setCode(event.target.value)} required />
      ) : (
        <AwaitingApp />
      )}
      {error && <Notice>{t(errorKey(error), { defaultValue: t("common.error") })}</Notice>}
      <div className="flex justify-end gap-2">
        {((action === null && usesPin) || action === "AUTHENTICATOR_VERIFICATION") && (
          <Button type="submit" loading={start.isPending || confirm.isPending}>
            {t(action === null ? "investments.trade_republic.start" : "investments.trade_republic.confirm")}
          </Button>
        )}
      </div>
    </form>
  );
}

/**
 * The QR code in a camera viewfinder next to the two things to do with
 * it, and the way out to phone and PIN. The code stays on white so it
 * reads in the dark theme too; one that failed or lapsed fades behind the
 * button for a new one.
 */
function ScanCode({ payload, failed, onRenew, onUsePin }: { payload: string; failed: boolean; onRenew: () => void; onUsePin: () => void }) {
  const { t } = useTranslation();
  return (
    <div className="grid items-center gap-6 sm:grid-cols-[auto_minmax(0,1fr)] sm:gap-8">
      <div className="relative justify-self-center p-2.5">
        {VIEWFINDER_CORNERS.map((corner) => (
          <span key={corner} aria-hidden="true" className={`absolute size-7 border-primary ${corner}`} />
        ))}
        <div className="relative grid size-44 place-items-center overflow-hidden rounded-xl bg-white shadow-[0_1px_2px_rgb(0_0_0/0.06),0_10px_24px_-12px_rgb(0_0_0/0.3)]">
          {payload ? (
            <QRCodeSVG value={payload} size={148} fgColor="#121820" title={t("investments.trade_republic.scan")} className={failed ? "opacity-10 blur-[2px]" : ""} />
          ) : (
            !failed && <span className="size-36 animate-pulse rounded-lg bg-neutral-200 motion-reduce:animate-none" role="status" />
          )}
          {failed && (
            <Button type="button" size="sm" className="absolute" onClick={onRenew}>
              <RefreshCw />
              {t("investments.trade_republic.renew")}
            </Button>
          )}
        </div>
      </div>
      <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4">
        <ol className="grid gap-3">
          {["scan", "scan_confirm"].map((step, index) => (
            <li key={step} className="grid grid-cols-[auto_minmax(0,1fr)] items-baseline gap-3">
              <span aria-hidden="true" className="grid size-7 place-items-center rounded-full bg-primary/10 text-sm font-bold text-brand-text tabular-nums">
                {index + 1}
              </span>
              <span className="font-medium">{t(`investments.trade_republic.${step}`)}</span>
            </li>
          ))}
        </ol>
        <p className="pl-10 text-sm text-muted-foreground">{t("investments.trade_republic.scan_wait")}</p>
        <Button type="button" variant="link" className="ml-10 h-auto justify-self-start p-0 text-left whitespace-normal" onClick={onUsePin}>
          {t("investments.trade_republic.use_pin")}
        </Button>
      </div>
    </div>
  );
}

const VIEWFINDER_CORNERS = [
  "top-0 left-0 rounded-tl-2xl border-t-[3px] border-l-[3px]",
  "top-0 right-0 rounded-tr-2xl border-t-[3px] border-r-[3px]",
  "bottom-0 left-0 rounded-bl-2xl border-b-[3px] border-l-[3px]",
  "right-0 bottom-0 rounded-br-2xl border-r-[3px] border-b-[3px]",
];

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