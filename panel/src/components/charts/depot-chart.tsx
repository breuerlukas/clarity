import { useId } from "react";
import { useTranslation } from "react-i18next";
import { Area, ComposedChart, CartesianGrid, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ChartTooltip } from "@/components/charts/chart-tooltip";
import { formatDate, formatDay, formatMoney } from "@/lib/format";
import type { DepotPoint } from "@/lib/investments";

/**
 * The depot's value as a line with the fade beneath it, over the money
 * put in, drawn dashed. The gap between them is the gain; line and fade
 * turn soft red when the depot ends below what went in, so a loss never
 * hides behind brand green. There are no axes, only faint horizontal
 * lines: the exact figures show on hover, titled by hour for one day, by
 * weekday for one week and by date otherwise. Those two short views leave
 * the invested line out, so the curve follows the small moves instead of
 * stretching down to the money put in.
 */
export type DepotScale = "hour" | "weekday" | "date";

const titleText = (date: string, scale: DepotScale) =>
  scale === "hour" ? `${formatDay(date.slice(0, 10))}, ${date.slice(11)}` : scale === "weekday" ? formatDay(date) : formatDate(date);

export function DepotChart({ points, height, scale = "date" }: { points: DepotPoint[]; height: number; scale?: DepotScale }) {
  const { t } = useTranslation();
  const gradientId = useId();
  const last = points.at(-1);
  const color = last && last.value < last.invested ? "var(--negative)" : "var(--brand)";
  return (
    <div style={{ height }} role="img" aria-label={t("investments.chart_label")}>
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={points} margin={{ top: 8, right: 0, bottom: 2, left: 0 }}>
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.32} />
              <stop offset="100%" stopColor={color} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke="var(--divider)" />
          <XAxis dataKey="date" hide />
          <YAxis hide domain={["auto", "auto"]} />
          <Tooltip
            cursor={{ stroke: "var(--text-muted)", strokeWidth: 1 }}
            content={({ active, payload }) => {
              const point = payload?.[0]?.payload as DepotPoint | undefined;
              return active && point ? (
                <ChartTooltip
                  title={titleText(point.date, scale)}
                  rows={[
                    { label: t("investments.value"), value: formatMoney(point.value), swatch: color },
                    { label: t("investments.invested_label"), value: formatMoney(point.invested), swatch: "var(--text-label)" },
                    { label: t("investments.gain"), value: formatMoney(point.value - point.invested, "EUR", { signed: true }) },
                  ]}
                />
              ) : null;
            }}
          />
          {scale === "date" && <Line type="stepAfter" dataKey="invested" stroke="var(--text-label)" strokeWidth={1.5} strokeDasharray="4 4" dot={false} activeDot={false} isAnimationActive={false} />}
          <Area
            type="linear"
            dataKey="value"
            stroke={color}
            strokeWidth={2.5}
            strokeLinejoin="round"
            strokeLinecap="round"
            fill={`url(#${gradientId})`}
            dot={false}
            activeDot={{ r: 5, strokeWidth: 2, stroke: "var(--panel)", fill: color }}
            isAnimationActive={false}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
