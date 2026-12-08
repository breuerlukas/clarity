import { Skeleton } from "@/components/ui/skeleton";
import { Panel } from "@/components/panel";

/** The depot while it loads: the value with its curve, then the two panels and the list. */
export function DepotSkeleton() {
  return (
    <div className="grid gap-6" aria-busy="true">
      <Panel>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="grid gap-3">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-14 w-72 max-w-full" />
            <Skeleton className="h-4 w-60 max-w-full" />
          </div>
          <Skeleton className="h-10 w-64 rounded-full" />
        </div>
        <Skeleton className="h-[300px] rounded-2xl" />
      </Panel>
      <div className="grid gap-6 xl:grid-cols-2">
        <Panel>
          <Skeleton className="h-6 w-32" />
          <div className="grid items-center gap-8 sm:grid-cols-[168px_minmax(0,1fr)]">
            <Skeleton className="mx-auto size-[168px] rounded-full" />
            <div className="grid gap-3">
              {[0, 1, 2].map((row) => (
                <Skeleton key={row} className="h-4" />
              ))}
            </div>
          </div>
        </Panel>
        <Panel>
          <Skeleton className="h-6 w-32" />
          <div className="grid gap-5">
            {[0, 1, 2].map((row) => (
              <div key={row} className="grid gap-2">
                <Skeleton className="h-4 w-3/5" />
                <Skeleton className="h-2 rounded-full" />
              </div>
            ))}
          </div>
        </Panel>
      </div>
      <Panel>
        <Skeleton className="h-6 w-32" />
        {[0, 1, 2].map((row) => (
          <div key={row} className="grid grid-cols-[minmax(0,1fr)_96px_auto] items-center gap-4">
            <span className="grid gap-1.5">
              <Skeleton className="h-4 w-2/5" />
              <Skeleton className="h-3.5 w-3/5" />
            </span>
            <Skeleton className="h-9" />
            <Skeleton className="h-9 w-24" />
          </div>
        ))}
      </Panel>
    </div>
  );
}
