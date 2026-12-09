import { useTranslation } from "react-i18next";
import { formatMoney, formatPercent } from "@/lib/format";
import type { Performance } from "@/lib/investments";
import { cn } from "@/lib/utils";

/** "+205,00 € (+21 %)", green when up, plain when down; the sign says which. */
export function GainText({ performance, className }: { performance: Performance; className?: string }) {
  const { t } = useTranslation();
  const sign = performance.gain > 0 ? "+" : "";
  return (
    <span className={cn("figures", performance.gain > 0 && "text-positive", className)}>
      {formatMoney(performance.gain, "EUR", { signed: true })}{" "}
      <span className="text-muted-foreground">
        ({sign}
        {formatPercent(performance.share)})
      </span>
      <span className="sr-only">{t(performance.gain >= 0 ? "investments.up" : "investments.down")}</span>
    </span>
  );
}