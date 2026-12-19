import { useState } from "react";
import { cn } from "@/lib/utils";

/** The mark (three stripes on a green tile) and the name. */
export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <Mark />
      <b className="text-base tracking-tight text-foreground">Clarity</b>
    </span>
  );
}

const LINES = ["M6 8h12", "M6 12h12", "M6 16h8"];

/**
 * The three stripes on a green tile, without the name. While `playing`,
 * the stripes move like those of the loading screen, each a beat after
 * the one above. A stripe starts from rest and, once playing ends, runs
 * its round to the end before it stops, so the motion neither jumps in
 * nor snaps back.
 */
export function Mark({ className, playing = false }: { className?: string; playing?: boolean }) {
  const [finishing, setFinishing] = useState<boolean[]>([false, false, false]);
  const mark = (line: number, value: boolean) => setFinishing((current) => current.map((entry, index) => (index === line ? value : entry)));
  return (
    <span className={cn("grid size-7 shrink-0 place-items-center rounded-[9px] bg-primary", className)}>
      <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" strokeWidth="2.6" strokeLinecap="round" className="size-4 stroke-on-brand">
        {LINES.map((line, index) => (
          <path
            key={line}
            d={line}
            style={{ animationDelay: `${index * 160}ms` }}
            className={cn((playing || finishing[index]) && "mark-line-run")}
            onAnimationStart={() => mark(index, true)}
            onAnimationIteration={() => !playing && mark(index, false)}
          />
        ))}
      </svg>
    </span>
  );
}