import { Skeleton } from "@/components/ui/skeleton";
import { Panel } from "@/components/panel";
import { LedgerSkeleton } from "@/components/ledger";
import { cn } from "@/lib/utils";

/**
 * Stand-ins shaped like what loads into them, so the page doesn't jump when
 * the data arrives: the same panels, rows, figure tiles and chart heights.
 */
export function FiguresSkeleton({ count = 4 }: { count?: number }) {
  return (
    <section className="overflow-hidden rounded-[22px] border bg-card" aria-busy="true">
      <div className="-mr-px -mb-px grid grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: count }, (_, index) => (
          <div key={index} className="grid content-start gap-2.5 border-r border-b border-divider p-5 sm:p-6">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-7 w-32" />
          </div>
        ))}
      </div>
    </section>
  );
}

/** A big figure with a line under it and a chart below, like the spending room or the depot. */
export function HeroSkeleton({ chartHeight, className }: { chartHeight: number; className?: string }) {
  return (
    <Panel className={className}>
      <div className="grid gap-3" aria-busy="true">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-12 w-64 max-w-full" />
        <Skeleton className="h-4 w-56 max-w-full" />
        <Skeleton className="mt-3 rounded-[14px]" style={{ height: chartHeight }} />
      </div>
    </Panel>
  );
}

function TitleSkeleton() {
  return <Skeleton className="h-6 w-36" />;
}

/** A titled panel holding one chart of the given height. */
export function ChartPanelSkeleton({ height, className }: { height: number; className?: string }) {
  return (
    <Panel className={className}>
      <div className="grid gap-5" aria-busy="true">
        <TitleSkeleton />
        <Skeleton className="rounded-[14px]" style={{ height }} />
      </div>
    </Panel>
  );
}

/** A titled panel holding a list of rows. */
export function ListPanelSkeleton({ rows, className }: { rows: number; className?: string }) {
  return (
    <Panel className={className}>
      <div className="grid gap-3" aria-busy="true">
        <TitleSkeleton />
        <LedgerSkeleton rows={rows} />
      </div>
    </Panel>
  );
}

/** One savings goal card: icon and name, amounts, the progress bar. */
export function GoalCardSkeleton() {
  return (
    <section className="grid gap-5 rounded-[22px] border bg-card p-6" aria-busy="true">
      <div className="flex items-center gap-3">
        <Skeleton className="size-11 rounded-full" />
        <span className="grid flex-1 gap-1.5">
          <Skeleton className="h-5 w-2/5" />
          <Skeleton className="h-3.5 w-1/4" />
        </span>
      </div>
      <Skeleton className="h-9 w-40" />
      <Skeleton className="h-2.5 rounded-full" />
      <div className="flex justify-between">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-9 w-28 rounded-full" />
      </div>
    </section>
  );
}

/** Two list panels side by side on wide screens, like grouped lists. */
export function ListGridSkeleton({ rows, className }: { rows: number; className?: string }) {
  return (
    <div className={cn("grid items-start gap-6 xl:grid-cols-2", className)}>
      <ListPanelSkeleton rows={rows} />
      <ListPanelSkeleton rows={Math.max(2, rows - 2)} />
    </div>
  );
}
