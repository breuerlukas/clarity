import { useTranslation } from "react-i18next";

/**
 * Shown while session and setup status load. The three stripes of the mark
 * pulse one after another; the whole thing fades in after a short delay so
 * fast loads never flash it. Reduced motion keeps the stripes still.
 */
export function Splash() {
  const { t } = useTranslation();
  return (
    <div
      className="grid min-h-dvh place-items-center animate-in fill-mode-backwards delay-200 duration-500 fade-in motion-reduce:animate-none"
      role="status"
    >
      <div className="grid justify-items-center gap-4">
        <span className="grid size-14 place-items-center rounded-[18px] bg-primary">
          <span className="grid w-8 gap-[5px]">
            {[0, 1, 2].map((stripe) => (
              <span
                key={stripe}
                style={{ animationDelay: `${stripe * 160}ms` }}
                className="h-[6px] origin-left animate-stripe rounded-full bg-on-brand motion-reduce:animate-none"
              />
            ))}
          </span>
        </span>
        <b className="text-base tracking-tight">Clarity</b>
      </div>
      <span className="sr-only">{t("common.loading")}</span>
    </div>
  );
}
