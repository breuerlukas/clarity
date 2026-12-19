import { useTranslation } from "react-i18next";
import type { TFunction } from "i18next";
import {
  ArrowLeftRight,
  Calendar,
  ChartLine,
  ChartPie,
  FileSignature,
  Landmark,
  LayoutGrid,
  ReceiptText,
  Target,
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
} from "@/components/ui/sidebar";
import { useSpace, useSpacePath } from "@/hooks/use-space";
import type { SpaceKind } from "@/lib/api";
import { SidebarNavigation, type NavGroup } from "@/layouts/panel/navigation";
import { SidebarUser } from "@/layouts/panel/sidebar-user";
import { SpaceSwitcher } from "@/layouts/panel/space-switcher";

/** The pages of a space, which depend on its kind. */
function spaceNavigation(
  t: TFunction,
  kind: SpaceKind,
  path: (page?: string) => string,
): NavGroup[] {
  const pages =
    kind === "BUSINESS"
      ? [
          { title: t("nav.overview"), url: path(), icon: LayoutGrid },
          { title: t("nav.contracts"), url: path("/contracts"), icon: FileSignature },
          { title: t("nav.invoices"), url: path("/invoices"), icon: ReceiptText },
        ]
      : [
          { title: t("nav.overview"), url: path(), icon: LayoutGrid },
          { title: t("nav.transactions"), url: path("/transactions"), icon: ArrowLeftRight },
          { title: t("nav.subscriptions"), url: path("/subscriptions"), icon: Calendar },
          { title: t("nav.goals"), url: path("/goals"), icon: Target },
          { title: t("nav.investments"), url: path("/investments"), icon: ChartLine },
          { title: t("nav.statistics"), url: path("/statistics"), icon: ChartPie },
        ];
  return [
    { label: t("nav.finances"), items: pages },
    {
      label: t("nav.banking"),
      items: [{ title: t("nav.accounts"), url: path("/accounts"), icon: Landmark }],
    },
  ];
}

/**
 * The sidebar: the space switcher behind the mark, the open space's pages
 * in labelled groups, and the owner at the foot behind a hairline.
 */
export function AppSidebar() {
  const { t } = useTranslation();
  const space = useSpace();
  const path = useSpacePath();
  return (
    <Sidebar collapsible="offcanvas" className="z-40">
      <SidebarHeader className="px-3.5 pt-[22px] pb-0">
        <SpaceSwitcher />
      </SidebarHeader>
      <SidebarContent className="px-3.5 pt-[26px]">
        <SidebarNavigation groups={spaceNavigation(t, space.kind, path)} />
      </SidebarContent>
      <SidebarFooter className="gap-0 px-3.5 pt-0 pb-[22px]">
        <SidebarUser />
      </SidebarFooter>
    </Sidebar>
  );
}
