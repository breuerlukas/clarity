import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, Navigate, useLocation, useParams } from "react-router";
import { ChevronLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/notice";
import { PageHeader, StatRow, StatTile } from "@/components/panel";
import { useInvestments } from "@/hooks/use-investments";
import { useSpacePath } from "@/hooks/use-space";
import { isoDate } from "@/lib/dates";
import { formatDate, formatMoney, formatPercent } from "@/lib/format";
import { holdings } from "@/lib/investments";
import { DepotHero } from "@/pages/investments/depot-hero";
import { DepotSkeleton } from "@/pages/investments/depot-skeleton";
import { PositionDialog } from "@/pages/investments/position-dialog";

/**
 * One position on its own page: its value and gain with the curve over
 * the chosen range, as the depot shows them for all positions together,
 * and below what it is made of. Editing it, which is also how its price
 * gets updated, opens from the header. A position that does not exist (any
 * more, after deleting it here) leads back to the depot.
 */
export function PositionPage() {
  const { t } = useTranslation();
  const { position: id } = useParams();
  const path = useSpacePath();
  const { search } = useLocation();
  const investments = useInvestments();
  const [editing, setEditing] = useState(false);
  const holding = holdings(investments.data?.positions ?? []).find((entry) => entry.position.id === id);
  if (investments.data && !holding) {
    return <Navigate to={path("/investments")} replace />;
  }
  const back = (
    <Link to={{ pathname: path("/investments"), search }} className="inline-flex items-center gap-1 rounded-sm hover:text-foreground">
      <ChevronLeft className="size-3.5" aria-hidden />
      {t("investments.title")}
    </Link>
  );
  if (!holding) {
    return (
      <div className="flex flex-col gap-4">
        <PageHeader title="" subtitle={back} flush />
        {investments.isError ? <Notice>{t("common.error")}</Notice> : <DepotSkeleton />}
      </div>
    );
  }
  const { position, share } = holding;
  return (
    <div className="flex flex-col gap-4">
      <PageHeader title={position.name} subtitle={back} flush>
        <Button variant="outline" onClick={() => setEditing(true)}>
          {t("investments.edit")}
        </Button>
      </PageHeader>
      <DepotHero
        title={t("investments.legend_value")}
        positions={[position]}
        prices={investments.data!.prices.filter((price) => price.position === position.id)}
        today={isoDate(new Date())}
      />
      <StatRow>
        <StatTile label={t("investments.quantity")}>{position.quantity.toLocaleString()}</StatTile>
        <StatTile label={t("investments.buy_price")}>{formatMoney(position.buy_price)}</StatTile>
        <StatTile label={t("investments.price")}>{formatMoney(position.price)}</StatTile>
        <StatTile label={t("investments.depot_share")}>{formatPercent(share)}</StatTile>
      </StatRow>
      <p className="figures flex flex-wrap gap-x-4 gap-y-1 px-1 text-xs text-muted-foreground">
        <span>{t("investments.price_from", { date: formatDate(position.price_date) })}</span>
        {position.isin && <span>{position.isin}</span>}
      </p>
      <PositionDialog open={editing} position={position} onClose={() => setEditing(false)} />
    </div>
  );
}