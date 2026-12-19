import { Link, useLocation } from "react-router";
import type { LucideIcon } from "lucide-react";
import { useSidebar } from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";
import { activeUrl } from "@/layouts/panel/active-url";

export interface NavItem {
  title: string;
  url: string;
  icon: LucideIcon;
}

export interface NavGroup {
  label?: string;
  items: NavItem[];
}


export function SidebarNavigation({ groups }: { groups: NavGroup[] }) {
  const { pathname } = useLocation();
  const active = activeUrl(
    pathname,
    groups.flatMap((group) => group.items.map((item) => item.url)),
  );
  return (
    <nav className="flex flex-col">
      {groups.map((group, index) => (
        <div key={group.label ?? index} className="flex flex-col gap-0.5">
          {group.label && (
            <span className={cn("px-3 pb-2 text-[11px] leading-[15px] font-bold tracking-[0.08em] text-label uppercase", index > 0 && "pt-[22px]")}>
              {group.label}
            </span>
          )}
          {group.items.map((item) => (
            <SidebarLink key={item.url} item={item} active={item.url === active} />
          ))}
        </div>
      ))}
    </nav>
  );
}

/**
 * Active: a dark green tint, white text, a green icon and a 3 px bar at
 * the sidebar's left edge; the others stay muted.
 */
function SidebarLink({ item, active }: { item: NavItem; active: boolean }) {
  const { isMobile, setOpenMobile } = useSidebar();
  const Icon = item.icon;
  return (
    <Link
      to={item.url}
      aria-current={active ? "page" : undefined}
      onClick={() => isMobile && setOpenMobile(false)}
      className={cn(
        "relative flex items-center gap-3 rounded-[12px] px-3 py-[11px] text-sm leading-[19px] font-semibold transition-colors",
        active
          ? "bg-nav-active text-nav-active-text before:absolute before:inset-y-[9px] before:-left-3.5 before:w-[3px] before:rounded-r-[3px] before:bg-brand"
          : "text-nav-text hover:bg-panel hover:text-foreground",
      )}
    >
      <Icon size={18} strokeWidth={1.8} className={active ? "text-brand" : undefined} aria-hidden />
      <span className="truncate">{item.title}</span>
    </Link>
  );
}
