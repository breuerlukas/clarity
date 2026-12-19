import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Pencil } from "lucide-react";
import { Chip, ProgressBar } from "@/components/panel";
import { Button } from "@/components/ui/button";
import type { MonthlyBudget, SpendingRoom } from "@/lib/budget";
import { formatMoney, formatPercent, formatShortDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { MonthlyBudgetDialog } from "@/pages/overview/monthly-budget-dialog";

/**
 * How much of the money meant for this pay cycle is left, and per day. The
 * bar shows what is spent against where today lies in the cycle; the
 * accounts only give context beneath: what lies there, the fixed costs
 * still due and the money set aside, and a warning when that is less than
 * the budget. Without a budget and without a known salary it asks for one.
 */
export function SpendingRoomCard({ room, budget }: { room: SpendingRoom; budget: MonthlyBudget | null }) {
  const { t } = useTranslation();
  const [editing, setEditing] = useState(false);
  const over = budget !== null && budget.left < 0;
  const uncovered = budget !== null && budget.left > room.room;
  return (
    <section className="flex min-w-0 flex-[1_1_440px] flex-col gap-3.5 rounded-[22px] border bg-card px-6 py-[22px]">
      <div className="flex items-baseline justify-between gap-3 text-sm font-bold text-muted-foreground">
        <h2 className="flex items-center gap-1">
          {room.basedOnSalary ? t("room.title_salary", { date: formatShortDate(room.payday) }) : t("room.title_month")}
          <Button variant="ghost" size="icon" className="size-6 rounded-md" onClick={() => setEditing(true)} aria-label={t("room.edit_budget")}>
            <Pencil className="size-3" />
          </Button>
        </h2>
        <span className="figures text-xs font-semibold">{t("room.days_left", { count: room.daysLeft })}</span>
      </div>
      {budget ? (
        <div className="flex flex-wrap items-baseline gap-x-3.5 gap-y-2">
          <span className={cn("figures text-[52px] leading-none font-extrabold tracking-[-0.045em]", over && "text-negative")}>{formatMoney(budget.left)}</span>
          {over ? (
            <Chip className="bg-negative/12 text-negative">{t("room.over", { amount: formatMoney(-budget.left) })}</Chip>
          ) : (
            <Chip>{t("room.chip_per_day", { amount: formatMoney(budget.perDay) })}</Chip>
          )}
        </div>
      ) : (
        <Button className="self-start" onClick={() => setEditing(true)}>
          {t("room.set_budget")}
        </Button>
      )}
      {uncovered && <p className="text-xs font-bold text-warning">{t("room.uncovered", { amount: formatMoney(room.room) })}</p>}
      <div className="mt-auto flex flex-col gap-2.5 pt-3">
        <div className="relative pb-5">
          <ProgressBar tall share={budget ? budget.share : room.progress} marker={budget ? room.progress : undefined} color={over ? "var(--negative)" : undefined} />
          {budget && (
            <span className="absolute top-4 -translate-x-1/2 text-[11px] font-bold text-muted-foreground" style={{ left: `${room.progress * 100}%` }}>
              {t("room.today_marker")}
            </span>
          )}
        </div>
        {budget && (
          <div className="figures flex justify-between gap-4 text-xs font-bold text-muted-foreground">
            <span>{t("room.spent_share", { percent: formatPercent(budget.share) })}</span>
            <span>{t("room.budget_limit", { limit: formatMoney(budget.limit) })}</span>
          </div>
        )}
        <div className="mt-0.5 flex gap-3 border-t border-divider pt-3">
          <Figure label={t("room.everyday")} value={formatMoney(room.balance)} />
          <Figure label={t("room.fixed_until_payday", { count: 1 })} value={formatMoney(-room.reserved || 0)} />
          {room.setAside > 0 && <Figure label={t("room.set_aside")} value={formatMoney(-room.setAside)} />}
        </div>
      </div>
      <MonthlyBudgetDialog open={editing} budget={budget} onClose={() => setEditing(false)} />
    </section>
  );
}

/** A small figure under the bar: its label above the amount. */
function Figure({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid min-w-0 flex-1 gap-0.5">
      <span className="truncate text-xs font-semibold text-muted-foreground">{label}</span>
      <span className="figures text-sm font-extrabold">{value}</span>
    </div>
  );
}