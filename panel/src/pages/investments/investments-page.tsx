import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/notice";
import { PageHeader, Panel, PanelSkeleton } from "@/components/panel";
import { useInvestments } from "@/hooks/use-investments";
import type { InvestmentPosition } from "@/lib/api";
import { formatDate, formatMoney } from "@/lib/format";
import { depotPerformance, positionPerformance } from "@/lib/investments";
import { GainText } from "@/pages/investments/gain-text";
import { PositionDialog } from "@/pages/investments/position-dialog";

/**
 * The depot: its total value and gain on top, then every position with
 * units, value and gain. Clicking a position edits it, which is also how
 * its price gets updated.
 */
export function InvestmentsPage() {
  const { t } = useTranslation();
  const positions = useInvestments();
  const [editing, setEditing] = useState<{ position: InvestmentPosition | null } | null>(null);
  return (
    <>
      <PageHeader title={t("investments.title")}>
        <Button onClick={() => setEditing({ position: null })}>
          <Plus />
          {t("investments.create")}
        </Button>
      </PageHeader>
      {positions.isError && <Notice className="mb-6">{t("common.error")}</Notice>}
      {positions.isPending && <PanelSkeleton className="h-56" />}
      {positions.data?.length === 0 && (
        <Panel>
          <p className="text-muted-foreground">{t("investments.empty")}</p>
        </Panel>
      )}
      {positions.data && positions.data.length > 0 && (
        <div className="grid gap-6">
          <DepotSummary positions={positions.data} />
          <Panel title={t("investments.positions")}>
            <ul className="-mx-2 grid">
              {positions.data.map((position) => (
                <PositionRow key={position.id} position={position} onEdit={() => setEditing({ position })} />
              ))}
            </ul>
          </Panel>
        </div>
      )}
      <PositionDialog open={editing !== null} position={editing?.position ?? null} onClose={() => setEditing(null)} />
    </>
  );
}

function DepotSummary({ positions }: { positions: InvestmentPosition[] }) {
  const { t } = useTranslation();
  const depot = depotPerformance(positions);
  return (
    <Panel>
      <div className="grid gap-1">
        <span className="text-sm text-muted-foreground">{t("investments.value")}</span>
        <span className="figures text-4xl font-extrabold tracking-tight">{formatMoney(depot.value)}</span>
        <GainText performance={depot} className="text-[15px] font-semibold" />
        <span className="text-sm text-muted-foreground">
          {t("investments.invested", { amount: formatMoney(depot.cost) })}
        </span>
      </div>
    </Panel>
  );
}

function PositionRow({ position, onEdit }: { position: InvestmentPosition; onEdit: () => void }) {
  const { t } = useTranslation();
  const performance = positionPerformance(position);
  return (
    <li>
      <button
        type="button"
        onClick={onEdit}
        className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-0.5 rounded-2xl px-2 py-3 text-left transition-colors hover:bg-raised"
      >
        <b className="truncate font-semibold">{position.name}</b>
        <span className="figures text-right font-semibold">{formatMoney(performance.value)}</span>
        <span className="truncate text-sm text-muted-foreground">
          {t("investments.row_detail", {
            quantity: position.quantity.toLocaleString(),
            price: formatMoney(position.price),
            date: formatDate(position.price_date),
          })}
        </span>
        <GainText performance={performance} className="text-right text-sm" />
      </button>
    </li>
  );
}