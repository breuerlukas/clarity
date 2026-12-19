import { Outlet } from "react-router";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { AppSidebar } from "@/layouts/panel/app-sidebar";
import { AppHeader } from "@/layouts/panel/header";
import { SettingsDialogProvider } from "@/layouts/settings/settings-dialog-provider";
import { useAmountsHidden } from "@/lib/privacy";

/**
 * Sidebar and the page; the topbar only exists where the sidebar slides
 * over the content. Content is at most 1120 px wide and centers. The page mounts
 * anew when amounts are hidden or shown, so every formatted amount follows;
 * the data comes from the query cache, nothing loads again.
 */
export function PanelLayout() {
  const [hidden] = useAmountsHidden();
  return (
    <SidebarProvider>
      <SettingsDialogProvider>
        <AppSidebar />
        <SidebarInset className="min-w-0">
          <AppHeader />
          <div className="mx-auto flex w-full max-w-[1664px] min-w-0 flex-1 flex-col px-4 pt-6 pb-10 sm:px-10">
            <Outlet key={String(hidden)} />
          </div>
        </SidebarInset>
      </SettingsDialogProvider>
    </SidebarProvider>
  );
}
