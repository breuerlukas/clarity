import { useId } from "react";
import { linePath, linePoints } from "@/lib/chart-path";

const WIDTH = 600;
const HEIGHT = 140;

/**
 * A bare line over time with the fade beneath it that every line in the
 * panel has: the line's colour at 32 % on top, gone at the bottom. Drawn as
 * plain SVG that stretches to its box, so it needs no chart library and no
 * measuring; the stroke keeps its 2.5 px at any width.
 */
export function AreaLine({
  values,
  color = "var(--brand)",
  label,
  className,
}: {
  values: number[];
  color?: string;
  /** What the line shows, for screen readers. */
  label: string;
  className?: string;
}) {
  const gradient = useId();
  if (values.length < 2) {
    return <span className={className} />;
  }
  const line = linePath(linePoints(values, WIDTH, HEIGHT, 6));
  return (
    <svg role="img" aria-label={label} viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="none" className={className}>
      <defs>
        <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={color} stopOpacity="0.32" />
          <stop offset="1" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={`${line} L${WIDTH},${HEIGHT} L0,${HEIGHT} Z`} fill={`url(#${gradient})`} />
      <path d={line} fill="none" stroke={color} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}