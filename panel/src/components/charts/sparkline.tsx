import { Line, LineChart, ResponsiveContainer, YAxis } from "recharts";

/** A bare price line for a list row; green when it ends higher than it began. */
export function Sparkline({ points, className }: { points: { date: string; price: number }[]; className?: string }) {
  if (points.length < 2) {
    return <span className={className} />;
  }
  const rising = points.at(-1)!.price >= points[0].price;
  return (
    <span className={className} aria-hidden="true">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={points} margin={{ top: 2, right: 2, bottom: 2, left: 2 }}>
          <YAxis hide domain={["dataMin", "dataMax"]} />
          <Line type="monotone" dataKey="price" stroke={rising ? "var(--brand)" : "var(--warning)"} strokeWidth={1.75} dot={false} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </span>
  );
}
