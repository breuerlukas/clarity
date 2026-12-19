import { useLocation } from "react-router";
import { useTranslation } from "react-i18next";
import { PanelLeft } from "lucide-react";
import { useSidebar } from "@/components/ui/sidebar";

/**
 * The slim bar on narrow screens, where the sidebar slides over the
 * content: its toggle and the name of the open page. Wide screens show the
 * sidebar all the time and need no bar.
 */
export function AppHeader() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const { toggleSidebar } = useSidebar();
  const [, , page] = pathname.split("/").filter(Boolean);
  return (
    <header className="flex h-14 shrink-0 items-center gap-2 border-b border-sidebar-border px-3 min-[900px]:hidden">
      <button
        type="button"
        onClick={toggleSidebar}
        aria-label={t("nav.toggle_sidebar")}
        className="grid size-9 shrink-0 place-items-center rounded-[10px] text-muted-foreground transition-colors hover:bg-panel hover:text-foreground"
      >
        <PanelLeft size={18} aria-hidden />
      </button>
      <span className="truncate text-sm font-bold">{t(page ? `nav.${page}` : "nav.overview")}</span>
    </header>
  );
}