import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Wordmark } from "@/components/wordmark";
import { cn } from "@/lib/utils";

/**
 * Setup and login: one card in the middle of the page, the mark above it.
 * Multi-step flows pass their step; the bars at the top echo the stripes of
 * the mark and the card slides in again whenever the step changes.
 */
export function AuthLayout({
  children,
  step,
}: {
  children: ReactNode;
  step?: { current: number; total: number };
}) {
  const { t } = useTranslation();
  return (
    <div className="flex min-h-dvh flex-col items-center px-4 py-12 sm:justify-center">
      <div className="w-full max-w-[420px]">
        <Wordmark className="mb-8" />
        <div className="rounded-3xl border bg-card p-6 sm:p-8">
          {step && <StepBars {...step} label={t("auth.step", step)} />}
          <div
            key={step?.current}
            className="animate-in duration-300 fade-in slide-in-from-right-3 motion-reduce:animate-none"
          >
            {children}
          </div>
        </div>
        <p className="mt-6 text-center text-sm text-muted-foreground">{t("auth.promise")}</p>
      </div>
    </div>
  );
}

function StepBars({
  current,
  total,
  label,
}: {
  current: number;
  total: number;
  label: string;
}) {
  return (
    <div role="img" aria-label={label} className="mb-6 flex gap-1.5">
      {Array.from({ length: total }, (_, index) => (
        <span
          key={index}
          className={cn(
            "h-1.5 flex-1 rounded-full transition-colors duration-300",
            index < current ? "bg-primary" : "bg-raised-strong",
          )}
        />
      ))}
    </div>
  );
}
