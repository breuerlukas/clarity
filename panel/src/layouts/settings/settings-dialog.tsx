import { useTranslation } from "react-i18next";
import { Bell, Settings2, Shapes, ShieldCheck, UserRound, type LucideIcon } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { AppearanceSection } from "@/pages/settings/appearance-section";
import { AccountSection } from "@/pages/settings/account-section";
import { CategoriesSection } from "@/pages/settings/categories-section";
import { NotificationsSection } from "@/pages/settings/notifications-section";
import { SecuritySection } from "@/pages/settings/security-section";
import packageInformation from "@/../package.json";

export type SettingsSectionId = "appearance" | "categories" | "notifications" | "account" | "security";

const SECTIONS: { id: SettingsSectionId; icon: LucideIcon; Content: () => React.ReactNode }[] = [
  { id: "appearance", icon: Settings2, Content: AppearanceSection },
  { id: "categories", icon: Shapes, Content: CategoriesSection },
  { id: "notifications", icon: Bell, Content: NotificationsSection },
  { id: "account", icon: UserRound, Content: AccountSection },
  { id: "security", icon: ShieldCheck, Content: SecuritySection },
];

/**
 * The settings as a dialog over the page: sections on the left, the chosen
 * one on the right, the version at the foot. On phones the sections become
 * a row of tabs above the content, scrolling in a box of their own that
 * ends before the close button, and the sheet keeps one height so it does
 * not jump between sections. The content scrolls in a positioned box:
 * Radix puts the hidden input of a switch inside a form absolutely, and
 * without it that input stretched the whole dialog below the form.
 */
export function SettingsDialog({
  open,
  onOpenChange,
  section,
  onSectionChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  section: SettingsSectionId;
  onSectionChange: (section: SettingsSectionId) => void;
}) {
  const { t } = useTranslation();
  const current = SECTIONS.find((entry) => entry.id === section) ?? SECTIONS[0];
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        closeLabel={t("common.close")}
        className="flex h-[88dvh] flex-col gap-0 overflow-hidden p-0 sm:h-auto sm:max-w-[880px] sm:p-0"
      >
        <DialogTitle className="sr-only">{t("nav.settings")}</DialogTitle>
        <DialogDescription className="sr-only">{t(`settings.description_${current.id}`)}</DialogDescription>
        <div className="flex min-h-0 min-w-0 flex-1 flex-col sm:h-[580px] sm:flex-none sm:flex-row">
          <nav
            aria-label={t("nav.settings")}
            className="flex shrink-0 gap-1 border-b border-divider bg-raised p-3 pr-12 sm:w-[220px] sm:flex-col sm:rounded-l-3xl sm:border-r sm:border-b-0 sm:p-4"
          >
            <span className="hidden px-3 pt-1 pb-3 text-sm font-extrabold sm:block">
              {t("nav.settings")}
            </span>
            <div className="flex min-w-0 gap-1 overflow-x-auto [scrollbar-width:none] sm:contents">
              {SECTIONS.map(({ id, icon: Icon }) => {
                const active = id === current.id;
                return (
                  <button
                    key={id}
                    type="button"
                    aria-current={active ? "page" : undefined}
                    onClick={(event) => {
                      event.currentTarget.scrollIntoView({ block: "nearest", inline: "nearest" });
                      onSectionChange(id);
                    }}
                    className={cn(
                      "flex h-10 shrink-0 items-center gap-2.5 rounded-xl px-3 text-sm whitespace-nowrap transition-colors",
                      active
                        ? "bg-brand/12 font-extrabold text-nav-active-text"
                        : "text-nav-text hover:bg-panel hover:text-foreground",
                    )}
                  >
                    <Icon size={17} className={active ? "text-brand" : "text-nav-icon"} aria-hidden />
                    {t(`settings.section_${id}`)}
                  </button>
                );
              })}
            </div>
            <span className="mt-auto hidden px-3 text-xs text-muted-foreground sm:block">
              {t("settings.version", { version: packageInformation.version })}
            </span>
          </nav>
          <div className="relative min-w-0 flex-1 overflow-y-auto p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:p-7">
            <current.Content />
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
