import { useTranslation } from "react-i18next";
import { ChevronRight } from "lucide-react";
import { Sparkline } from "@/components/charts/sparkline";
import { Panel } from "@/components/panel";
import type { InvestmentPosition, InvestmentPrice } from "@/lib/api";
import { formatDate, formatMoney } from "@/lib/format";
import { priceSeries, type Holding } from "@/lib/investments";
import { GainText } from "@/pages/investments/gain-text";

/** Every position with its price line, value and gain; a click edits it. */
export function PositionsPanel({
  holdings,
  prices,
  onEdit,
}: {
  holdings: Holding[];
  prices: InvestmentPrice[];
  onEdit: (position: InvestmentPosition) => void;
}) {
  const { t } = useTranslation();
  return (
    <Panel title={t("investments.positions")}>
      <ul className="-mx-2 grid">
        {holdings.map(({ position, performance }) => (
          <li key={position.id}>
            <button
              type="button"
              onClick={() => onEdit(position)}
              className="group grid w-full grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-x-4 rounded-2xl px-2 py-3 text-left transition-colors hover:bg-raised sm:grid-cols-[minmax(0,1fr)_96px_auto_auto]"
            >
              <span className="grid min-w-0 gap-0.5">
                <b className="truncate font-semibold">{position.name}</b>
                <span className="truncate text-sm text-muted-foreground">
                  {t("investments.row_detail", {
                    quantity: position.quantity.toLocaleString(),
                    price: formatMoney(position.price),
                    date: formatDate(position.price_date),
                  })}
                </span>
              </span>
              <Sparkline points={priceSeries(position, prices)} className="hidden h-9 sm:block" />
              <span className="grid justify-items-end gap-0.5">
                <span className="figures font-semibold">{formatMoney(performance.value)}</span>
                <GainText performance={performance} className="text-sm" />
              </span>
              <ChevronRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
