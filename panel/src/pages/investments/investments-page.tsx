import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/notice";
import { PageHeader, Panel } from "@/components/panel";
import { useInvestments } from "@/hooks/use-investments";
import type { InvestmentPosition, InvestmentPrice } from "@/lib/api";
import { isoDate } from "@/lib/dates";
import { holdings } from "@/lib/investments";
import { AllocationPanel } from "@/pages/investments/allocation-panel";
import { DepotSkeleton } from "@/pages/investments/depot-skeleton";
import { DepotHero } from "@/pages/investments/depot-hero";
import { PerformancePanel } from "@/pages/investments/performance-panel";
import { PositionDialog } from "@/pages/investments/position-dialog";
import { PositionsPanel } from "@/pages/investments/positions-panel";
import { TradeRepublicLinkStatus } from "@/pages/investments/trade-republic-link";

/**
 * The depot: how its value developed against the money put in, how it
 * splits across the positions, which ones carry it, and every position with
 * its price line. Clicking a position edits it, which is also how its price
 * gets updated.
 */
export function InvestmentsPage() {
  const { t } = useTranslation();
  const investments = useInvestments();
  const [editing, setEditing] = useState<{ position: InvestmentPosition | null } | null>(null);
  const positions = investments.data?.positions;
  return (
    <>
      <PageHeader title={t("investments.title")}>
        <TradeRepublicLinkStatus />
        <Button onClick={() => setEditing({ position: null })}>
          <Plus />
          {t("investments.create")}
        </Button>
      </PageHeader>
      {investments.isError && <Notice className="mb-6">{t("common.error")}</Notice>}
      {investments.isPending && <DepotSkeleton />}
      {positions?.length === 0 && (
        <Panel>
          <p className="text-muted-foreground">{t("investments.empty")}</p>
        </Panel>
      )}
      {positions && positions.length > 0 && (
        <Depot positions={positions} prices={investments.data!.prices} onEdit={(position) => setEditing({ position })} />
      )}
      <PositionDialog open={editing !== null} position={editing?.position ?? null} onClose={() => setEditing(null)} />
    </>
  );
}

function Depot({
  positions,
  prices,
  onEdit,
}: {
  positions: InvestmentPosition[];
  prices: InvestmentPrice[];
  onEdit: (position: InvestmentPosition) => void;
}) {
  const held = holdings(positions);
  return (
    <div className="grid gap-6">
      <DepotHero positions={positions} prices={prices} today={isoDate(new Date())} />
      <div className="grid gap-6 xl:grid-cols-2">
        <AllocationPanel holdings={held} />
        <PerformancePanel holdings={held} />
      </div>
      <PositionsPanel holdings={held} prices={prices} onEdit={onEdit} />
    </div>
  );
}
