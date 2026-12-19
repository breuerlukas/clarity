import { Skeleton } from "@/components/ui/skeleton";

/** The depot while it loads: the value with its curve, the position cards, the allocation bar. */
export function DepotSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-busy="true">
      <section className="flex flex-col gap-4 rounded-[22px] border bg-card px-6 py-[22px]">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="grid gap-2.5">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-[52px] w-72 max-w-full" />
          </div>
          <Skeleton className="h-11 w-64 rounded-[12px]" />
        </div>
        <Skeleton className="h-[220px] rounded-2xl" />
        <Skeleton className="h-4 w-56" />
      </section>
      <div className="flex flex-wrap gap-4">
        {[0, 1, 2].map((card) => (
          <section key={card} className="flex flex-[1_1_280px] flex-col gap-2.5 rounded-[22px] border bg-card px-5 py-[18px]">
            <Skeleton className="h-4 w-3/5" />
            <Skeleton className="h-3.5 w-2/5" />
            <Skeleton className="h-14" />
            <Skeleton className="h-7 w-1/2" />
          </section>
        ))}
      </div>
      <section className="flex flex-col gap-2 rounded-[22px] border bg-card px-[22px] py-4">
        <Skeleton className="h-2 rounded-full" />
        <Skeleton className="h-4 w-64 max-w-full" />
      </section>
    </div>
  );
}