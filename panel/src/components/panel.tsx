import type { ReactNode } from "react";
import { Link } from "react-router";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";

/** A card: one surface with a hairline border and an optional heading. */
export function Panel({
  title,
  aside,
  viewAll,
  children,
  className,
}: {
  title?: string;
  aside?: ReactNode;
  /** Where "View all ›" leads; omit for no link. */
  viewAll?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn(
        "flex min-w-0 flex-col gap-3 rounded-[22px] border bg-card px-[22px] py-5",
        className,
      )}
    >
      {title && <CardHeading title={title} aside={aside} viewAll={viewAll} />}
      {children}
    </section>
  );
}

/** Every card's header: the title (15/700) left, a link or note right. */
export function CardHeading({
  title,
  aside,
  viewAll,
}: {
  title: ReactNode;
  aside?: ReactNode;
  viewAll?: string;
}) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
      <h2 className="text-[15px] leading-tight font-bold">{title}</h2>
      {aside && <div className="text-xs text-muted-foreground">{aside}</div>}
      {viewAll && (
        <Link
          to={viewAll}
          className="rounded-md text-[13px] font-bold text-brand-text hover:underline"
        >
          {t("common.view_all")}
        </Link>
      )}
    </div>
  );
}

/**
 * A page's own heading row: the title (26/800) under an optional muted
 * line, and the page's actions at the right, each 44 px high.
 */
export function PageHeader({
  title,
  subtitle,
  flush = false,
  children,
}: {
  title: string;
  subtitle?: ReactNode;
  /** For a page that spaces its blocks itself, with a gap. */
  flush?: boolean;
  children?: ReactNode;
}) {
  return (
    <div className={cn("flex min-h-11 flex-wrap items-center justify-between gap-3", !flush && "mb-4")}>
      <div className="grid min-w-[min(100%,12rem)] flex-1 gap-0.5">
        {subtitle && <span className="text-[13px] font-semibold text-muted-foreground">{subtitle}</span>}
        <h1 className="text-[26px] leading-tight font-extrabold tracking-[-0.03em] break-words">
          {title}
        </h1>
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}

/**
 * One key figure as a tile: the label left, the value right. Tiles in a
 * row share the width evenly and wrap on narrow screens.
 */
export function StatTile({
  label,
  children,
  className,
}: {
  label: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className="flex min-h-16 min-w-0 flex-[1_1_200px] items-center justify-between gap-3 rounded-[18px] border bg-card px-[18px] py-4">
      <span className="shrink-0 text-[13px] font-semibold text-muted-foreground">{label}</span>
      <span className={cn("figures text-[22px] leading-[1.2] font-extrabold whitespace-nowrap", className)}>{children}</span>
    </div>
  );
}

/** A row of key-figure tiles. */
export function StatRow({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap gap-4">{children}</div>;
}

/** The small pill next to a big number: green on a green tint by default. */
export function Chip({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span className={cn("figures rounded-full bg-tint px-[11px] py-1.5 text-[13px] leading-none font-extrabold whitespace-nowrap text-brand-text", className)}>
      {children}
    </span>
  );
}

/**
 * A thin progress bar on a track. `marker` draws the white tick for
 * today's position, as a share from 0 to 1.
 */
export function ProgressBar({
  share,
  marker,
  color = "var(--brand)",
  tall = false,
  full = false,
}: {
  share: number;
  marker?: number;
  color?: string;
  tall?: boolean;
  /** Overspent: the whole track takes the colour. */
  full?: boolean;
}) {
  const height = tall ? "h-2" : "h-1.5";
  return (
    <div className={cn("relative rounded-full bg-track", height)} style={full ? { backgroundColor: color } : undefined}>
      {!full && <div className={cn("rounded-full", height)} style={{ width: `${Math.min(Math.max(share, 0), 1) * 100}%`, backgroundColor: color }} />}
      {marker !== undefined && (
        <span aria-hidden="true" className={cn("absolute w-0.5 bg-foreground", tall ? "-top-1 h-4" : "-top-[3px] h-3")} style={{ left: `${Math.min(Math.max(marker, 0), 1) * 100}%` }} />
      )}
    </div>
  );
}