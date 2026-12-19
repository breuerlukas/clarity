import { Link } from "react-router";
import { useTranslation } from "react-i18next";
import { ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader, Panel } from "@/components/panel";
import { useInvestments } from "@/hooks/use-investments";
import { useSpacePath } from "@/hooks/use-space";
import { cn } from "@/lib/utils";
import { InvestmentsCard } from "@/pages/overview/investments-card";

/**
 * Before the first bank: the overview's own cards in their usual places,
 * each holding a still outline of what will fill it and one line saying
 * so. The outlines do not pulse, so nothing looks like it is loading; the
 * only action sits where the money until payday will be.
 */
export function EmptyOverview() {
  const { t } = useTranslation();
  const path = useSpacePath();
  const investments = useInvestments().data;
  const positions = investments?.positions ?? [];
  return (
    <>
      <PageHeader title={t("nav.overview")} />
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-4">
          <RoomPlaceholder />
          <Panel title={t("overview.balance_title")}>
            <CurvePlaceholder />
            <Caption>{t("overview.empty_balance")}</Caption>
          </Panel>
          <Panel title={t("overview.recent")} className="flex-1">
            <RowsPlaceholder count={4} />
            <Caption>{t("overview.empty_recent")}</Caption>
          </Panel>
        </div>
        <div className="flex min-w-0 flex-col gap-4">
          <Panel title={t("nav.accounts")} viewAll={path("/accounts")}>
            <div className="grid gap-1">
              <span className="text-sm text-muted-foreground">{t("overview.total")}</span>
              <span className="figures text-3xl font-extrabold tracking-tight text-muted-foreground/40">– €</span>
            </div>
            <RowsPlaceholder count={2} compact />
            <Caption>{t("overview.empty_accounts")}</Caption>
          </Panel>
          {positions.length > 0 && <InvestmentsCard positions={positions} prices={investments?.prices ?? []} viewAll={path("/investments")} />}
          <Panel title={t("overview.due_soon")}>
            <RowsPlaceholder count={3} />
            <Caption>{t("overview.empty_upcoming")}</Caption>
          </Panel>
        </div>
      </div>
    </>
  );
}

/** Where the money until payday will be: the sum still open, and the way to fill it. */
function RoomPlaceholder() {
  const { t } = useTranslation();
  const path = useSpacePath();
  return (
    <section className="grid gap-5 rounded-[22px] border bg-card px-6 py-[22px]">
      <div className="grid gap-2">
        <span className="text-sm font-semibold text-muted-foreground">{t("overview.empty_room")}</span>
        <span className="figures text-[52px] leading-none font-extrabold tracking-[-0.045em] text-muted-foreground/30">– €</span>
      </div>
      <div className="grid max-w-lg gap-2">
        <h2 className="text-xl font-extrabold">{t("overview.empty_title")}</h2>
        <p className="text-muted-foreground">{t("overview.empty_text")}</p>
      </div>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <Button asChild>
          <Link to={path("/accounts")}>{t("accounts.connect")}</Link>
        </Button>
        <span className="flex items-center gap-2 text-sm text-muted-foreground">
          <ShieldCheck className="size-4" aria-hidden="true" />
          {t("overview.empty_read_only")}
        </span>
      </div>
      <span aria-hidden="true" className="block h-2.5 rounded-full bg-raised" />
    </section>
  );
}

/** A gentle made-up balance line, drawn faintly where the real one will run. */
function CurvePlaceholder() {
  return (
    <svg aria-hidden="true" viewBox="0 0 600 160" preserveAspectRatio="none" className="h-40 w-full text-muted-foreground/25">
      {[40, 80, 120].map((y) => (
        <line key={y} x1="0" x2="600" y1={y} y2={y} stroke="currentColor" strokeOpacity="0.4" strokeDasharray="2 6" />
      ))}
      <path
        d="M0 118 C60 112 90 120 140 104 S230 70 280 86 S370 112 420 74 S520 40 600 52"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeDasharray="6 8"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

/** Still rows shaped like a list entry: an icon, a name with a line under it, an amount. */
function RowsPlaceholder({ count, compact = false }: { count: number; compact?: boolean }) {
  return (
    <ul aria-hidden="true" className="grid gap-2">
      {Array.from({ length: count }, (_, index) => (
        <li key={index} className={cn("flex items-center gap-3 rounded-2xl bg-raised px-3", compact ? "py-3" : "py-2.5")}>
          {!compact && <span className="size-9 shrink-0 rounded-full bg-divider" />}
          <span className="grid flex-1 gap-1.5">
            <span className="h-2.5 rounded-full bg-divider" style={{ width: `${56 - index * 9}%` }} />
            <span className="h-2 w-1/4 rounded-full bg-divider/60" />
          </span>
          <span className="h-5 w-16 rounded-full bg-divider" />
        </li>
      ))}
    </ul>
  );
}

function Caption({ children }: { children: string }) {
  return <p className="text-sm text-muted-foreground">{children}</p>;
}