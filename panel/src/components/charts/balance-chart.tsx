import { useId } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ChartTooltip } from "@/components/charts/chart-tooltip";
import { spreadLabels } from "@/lib/chart-path";
import { formatDate, formatMoney, formatMonthShort } from "@/lib/format";

type Point = { date: string; balance: number };

/** The first day of every month in the curve. */
function monthStarts(data: Point[]): string[] {
  return data.filter((point, index) => index === 0 || point.date.slice(0, 7) !== data[index - 1].date.slice(0, 7)).map((point) => point.date);
}

/**
 * The balance over time as one green line with the fade beneath it and
 * some of the months named evenly below. There is no value axis: the exact amount shows
 * on hover. `grid` adds the faint horizontal lines of the larger charts.
 */
export function BalanceChart({
  data,
  height,
  grid = false,
  label,
}: {
  data: Point[];
  height: number;
  grid?: boolean;
  label: string;
}) {
  const gradientId = useId();
  return (
    <div style={{ height }} className="flex flex-col gap-2" role="img" aria-label={label}>
      <div className="min-h-0 flex-1">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 6, right: 0, bottom: 0, left: 0 }}>
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--brand)" stopOpacity={0.32} />
              <stop offset="100%" stopColor="var(--brand)" stopOpacity={0} />
            </linearGradient>
          </defs>
          {grid && <CartesianGrid vertical={false} stroke="var(--divider)" />}
          <XAxis dataKey="date" hide />
          <YAxis hide domain={["auto", "auto"]} />
          <Tooltip
            cursor={{ stroke: "var(--text-muted)", strokeWidth: 1 }}
            content={({ active, payload }) =>
              active && payload?.[0] ? (
                <ChartTooltip
                  title={formatDate(String(payload[0].payload.date))}
                  rows={[{ label, value: formatMoney(Number(payload[0].value)) }]}
                />
              ) : null
            }
          />
          <Area
            type="linear"
            dataKey="balance"
            stroke="var(--brand)"
            strokeWidth={2.5}
            strokeLinejoin="round"
            fill={`url(#${gradientId})`}
            dot={false}
            activeDot={{ r: 4, strokeWidth: 2, stroke: "var(--panel)", fill: "var(--brand)" }}
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
      </div>
      <div className="flex justify-between text-[11px] leading-none text-faint" aria-hidden="true">
        {spreadLabels(monthStarts(data)).map((date) => (
          <span key={date}>{formatMonthShort(date.slice(0, 7)).replace(".", "")}</span>
        ))}
      </div>
    </div>
  );
}