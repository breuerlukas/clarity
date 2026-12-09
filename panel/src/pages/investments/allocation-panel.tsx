import { useTranslation } from "react-i18next";
import { Pie, PieChart, ResponsiveContainer } from "recharts";
import { Swatch } from "@/components/charts/chart-tooltip";
import { Panel } from "@/components/panel";
import { formatMoney, formatPercent } from "@/lib/format";
import type { Holding } from "@/lib/investments";

const SLOTS = 5;
const colorOf = (index: number) => (index < SLOTS ? `var(--series-${index + 1})` : "var(--series-rest)");

/** How the depot splits up: a ring of the positions by value, with the legend beside it. */
export function AllocationPanel({ holdings }: { holdings: Holding[] }) {
  const { t } = useTranslation();
  const slices = holdings.map((holding, index) => ({ name: holding.position.name, value: holding.performance.value, fill: colorOf(index) }));
  return (
    <Panel title={t("investments.allocation")}>
      <div className="grid items-center gap-x-8 gap-y-5 sm:grid-cols-[168px_minmax(0,1fr)]">
        <div className="relative mx-auto size-[168px]" role="img" aria-label={t("investments.allocation")}>
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={slices} dataKey="value" nameKey="name" innerRadius="66%" outerRadius="100%" startAngle={90} endAngle={-270} stroke="var(--panel)" strokeWidth={2} isAnimationActive={false} />
            </PieChart>
          </ResponsiveContainer>
          <span className="absolute inset-0 grid place-content-center text-center">
            <b className="figures text-2xl leading-none font-extrabold">{holdings.length}</b>
            <span className="text-xs text-muted-foreground">{t("investments.positions_count", { count: holdings.length })}</span>
          </span>
        </div>
        <ul className="grid gap-2.5">
          {holdings.map((holding, index) => (
            <li key={holding.position.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 text-sm">
              <Swatch color={colorOf(index)} />
              <span className="truncate">{holding.position.name}</span>
              <span className="figures text-right">
                <b className="font-semibold">{formatPercent(holding.share)}</b>{" "}
                <span className="text-muted-foreground">{formatMoney(holding.performance.value, "EUR", { compact: true })}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </Panel>
  );
}
