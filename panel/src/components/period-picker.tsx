import { useTranslation } from "react-i18next";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Segmented } from "@/components/segmented";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { isoDate } from "@/lib/dates";
import {
  currentPeriod,
  customPeriod,
  isCurrentPeriod,
  periodLabel,
  shiftPeriod,
  type Period,
  type PeriodKind,
} from "@/lib/period";

const STEPPER = "flex h-11 items-center gap-1 rounded-[12px] border bg-card p-[3px]";

/**
 * Pick how far to look (month, quarter, year, last twelve months, days of
 * one's own or everything) and step through it with the arrows. One click
 * gets from "October" to "all of 2026". `compact` folds the choice into
 * the stepper: its label opens the kinds as a menu, so a page header only
 * carries the one control.
 */
export function PeriodPicker({
  period,
  kinds,
  compact = false,
  onChange,
}: {
  period: Period;
  kinds: PeriodKind[];
  compact?: boolean;
  onChange: (period: Period) => void;
}) {
  const { t } = useTranslation();
  const stepable = !["rolling", "custom", "all"].includes(period.kind);
  const label = stepable ? periodLabel(period) : t(`period.${period.kind}`);
  return (
    <div className="flex flex-wrap items-center gap-2">
      {!compact && (
        <Segmented<PeriodKind>
          label={t("period.label")}
          value={period.kind}
          options={kinds.map((kind) => ({ value: kind, label: t(`period.${kind}`) }))}
          onChange={(kind) => onChange(currentPeriod(kind))}
        />
      )}
      {(stepable || compact) && (
        <div className={STEPPER}>
          {stepable && (
            <StepButton label={t("period.previous")} onClick={() => onChange(shiftPeriod(period, -1))}>
              <ChevronLeft className="size-4" />
            </StepButton>
          )}
          {compact ? (
            <KindMenu period={period} kinds={kinds} label={label} onChange={onChange} />
          ) : (
            <span className="min-w-[120px] px-1 text-center text-sm font-extrabold" aria-live="polite">
              {label}
            </span>
          )}
          {stepable && (
            <StepButton label={t("period.next")} disabled={isCurrentPeriod(period)} onClick={() => onChange(shiftPeriod(period, 1))}>
              <ChevronRight className="size-4" />
            </StepButton>
          )}
        </div>
      )}
      {period.kind === "custom" && <CustomDays period={period} onChange={onChange} />}
    </div>
  );
}

/** The stepper's label as the way to another kind of period. */
function KindMenu({
  period,
  kinds,
  label,
  onChange,
}: {
  period: Period;
  kinds: PeriodKind[];
  label: string;
  onChange: (period: Period) => void;
}) {
  const { t } = useTranslation();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={`${t("period.label")}: ${label}`}
        className="h-9 min-w-[120px] rounded-[9px] px-2 text-center text-sm font-extrabold hover:bg-raised data-[state=open]:bg-raised"
      >
        {label}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="center" sideOffset={8} className="min-w-40 rounded-2xl">
        <DropdownMenuRadioGroup value={period.kind} onValueChange={(kind) => onChange(currentPeriod(kind as PeriodKind))}>
          {kinds.map((kind) => (
            <DropdownMenuRadioItem key={kind} value={kind}>
              {t(`period.${kind}`)}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function StepButton({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string;
  disabled?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="grid size-9 shrink-0 place-items-center rounded-[9px] text-foreground hover:bg-raised disabled:opacity-40 disabled:hover:bg-transparent"
    >
      {children}
    </button>
  );
}

/** From and to of a custom period; neither reaches past today. */
function CustomDays({ period, onChange }: { period: Period; onChange: (period: Period) => void }) {
  const { t } = useTranslation();
  const [from, to] = period.key.split("_");
  const today = isoDate(new Date());
  const field =
    "h-11 rounded-[12px] border border-control bg-card px-3 text-sm text-foreground outline-none focus-visible:border-primary";
  return (
    <div className="flex items-center gap-1.5">
      <input
        type="date"
        aria-label={t("period.from")}
        value={from}
        max={today}
        onChange={(event) => event.target.value && onChange(customPeriod(event.target.value, to))}
        className={field}
      />
      <span className="text-muted-foreground" aria-hidden>
        –
      </span>
      <input
        type="date"
        aria-label={t("period.to")}
        value={to}
        max={today}
        onChange={(event) => event.target.value && onChange(customPeriod(from, event.target.value))}
        className={field}
      />
    </div>
  );
}