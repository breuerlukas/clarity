import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/notice";
import { PageHeader, Panel } from "@/components/panel";
import { useInvestments } from "@/hooks/use-investments";
import { isoDate } from "@/lib/dates";
import { holdings } from "@/lib/investments";
import { DepotSkeleton } from "@/pages/investments/depot-skeleton";
import { DepotHero } from "@/pages/investments/depot-hero";
import { PositionCard } from "@/pages/investments/position-card";
import { PositionDialog } from "@/pages/investments/position-dialog";
import { seriesColor } from "@/pages/investments/series-color";
import { TradeRepublicLinkStatus } from "@/pages/investments/trade-republic-link";

/**
 * The depot: how its value developed against the money put in with its
 * key figures, and one card per position with its price line and share.
 * Clicking a position opens its own page.
 */
export function InvestmentsPage() {
  const { t } = useTranslation();
  const investments = useInvestments();
  const [creating, setCreating] = useState(false);
  const positions = investments.data?.positions;
  const held = holdings(positions ?? []);
  return (
    <div className="flex flex-col gap-4">
      <PageHeader title={t("investments.title")} flush>
        <TradeRepublicLinkStatus />
        <Button onClick={() => setCreating(true)}>{t("investments.create")}</Button>
      </PageHeader>
      {investments.isError && <Notice>{t("common.error")}</Notice>}
      {investments.isPending && <DepotSkeleton />}
      {positions?.length === 0 && (
        <Panel>
          <p className="text-sm text-muted-foreground">{t("investments.empty")}</p>
        </Panel>
      )}
      {positions && positions.length > 0 && (
        <>
          <DepotHero positions={positions} prices={investments.data!.prices} today={isoDate(new Date())} />
          <div className="grid gap-4 sm:grid-cols-2 sm:[&>*:last-child:nth-child(odd)]:col-span-2">
            {held.map((holding, index) => (
              <PositionCard key={holding.position.id} holding={holding} prices={investments.data!.prices} color={seriesColor(index)} />
            ))}
          </div>
        </>
      )}
      <PositionDialog open={creating} position={null} onClose={() => setCreating(false)} />
    </div>
  );
}