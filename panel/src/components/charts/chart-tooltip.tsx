import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * The small box of figures a chart shows for the point under the pointer:
 * what it is about on top, one line per figure beneath. A row can be set
 * off by a line above it and carry a tone, as a result does.
 */
export function ChartTooltip({
  title,
  rows,
}: {
  title: string;
  rows: { label: string; value: string; swatch?: string; tone?: "positive" | "negative"; divided?: boolean }[];
}) {
  return (
    <div className="grid min-w-[188px] gap-1.5 rounded-[12px] border bg-raised px-3.5 py-3 text-[13px] text-foreground shadow-[0_12px_32px_rgb(0_0_0/0.28)]">
      <span className="pb-0.5 text-xs font-bold text-muted-foreground">{title}</span>
      {rows.map((row) => (
        <span key={row.label} className={cn("flex items-center justify-between gap-5", row.divided && "mt-1 border-t border-divider pt-2")}>
          <span className="flex items-center gap-2 font-semibold text-muted-foreground">
            {row.swatch && <Swatch color={row.swatch} />}
            {row.label}
          </span>
          <span className={cn("figures font-extrabold", row.tone === "positive" && "text-positive", row.tone === "negative" && "text-negative")}>{row.value}</span>
        </span>
      ))}
    </div>
  );
}

export function Swatch({ color }: { color: string }) {
  return (
    <span
      className="inline-block size-2 shrink-0 rounded-[2px]"
      style={{ backgroundColor: color }}
      aria-hidden="true"
    />
  );
}

export function Legend({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted-foreground">{children}</div>;
}