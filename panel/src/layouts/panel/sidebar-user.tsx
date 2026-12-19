import { useTranslation } from "react-i18next";
import {
  Languages,
  LogOut,
  Monitor,
  Moon,
  Settings,
  Sun,
  SunMoon,
  type LucideIcon,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useSidebar } from "@/components/ui/sidebar";
import { useLogout } from "@/hooks/use-logout";
import { useSession } from "@/hooks/use-session";
import { LANGUAGES } from "@/locales/i18n";
import { useTheme, type ThemePreference } from "@/lib/theme";
import { HideAmountsButton } from "@/layouts/panel/hide-amounts-button";
import { useOpenSettings } from "@/layouts/settings/settings-dialog-context";

const THEMES: { value: ThemePreference; icon: LucideIcon }[] = [
  { value: "system", icon: Monitor },
  { value: "light", icon: Sun },
  { value: "dark", icon: Moon },
];

/**
 * The sidebar's last row behind a hairline: the owner's initial and name
 * open a menu with the settings, theme, language and logout; the eye next
 * to them hides every amount.
 */
export function SidebarUser() {
  const { t, i18n } = useTranslation();
  const { isMobile, setOpenMobile } = useSidebar();
  const openSettings = useOpenSettings();
  const session = useSession();
  const logout = useLogout();
  const [theme, setTheme] = useTheme();
  const name = session.data?.name ?? "";
  return (
    <div className="flex items-center gap-1 border-t border-sidebar-border px-1.5 pt-3.5">
      <DropdownMenu>
        <DropdownMenuTrigger className="flex min-w-0 flex-1 items-center gap-2.5 rounded-[10px] text-left">
          <span className="grid size-[34px] shrink-0 place-items-center rounded-full bg-avatar text-sm font-bold text-foreground">
            {name.slice(0, 1).toUpperCase()}
          </span>
          <span className="grid min-w-0 flex-1 leading-tight">
            <b className="truncate text-sm font-bold text-foreground">{name}</b>
            {import.meta.env.VITE_DEMO === "true" && <span className="truncate text-xs text-muted-foreground">{t("common.demo_mode")}</span>}
          </span>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          className="min-w-56 rounded-2xl"
          side={isMobile ? "top" : "right"}
          align="end"
          sideOffset={8}
        >
          <DropdownMenuLabel className="truncate">{name}</DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            onClick={() => {
              setOpenMobile(false);
              openSettings();
            }}
          >
            <Settings />
            {t("nav.settings")}
          </DropdownMenuItem>
          <DropdownMenuSub>
            <DropdownMenuSubTrigger>
              <SunMoon />
              {t("settings.theme")}
            </DropdownMenuSubTrigger>
            <DropdownMenuSubContent>
              <DropdownMenuRadioGroup
                value={theme}
                onValueChange={(value) => setTheme(value as ThemePreference)}
              >
                {THEMES.map((option) => (
                  <DropdownMenuRadioItem key={option.value} value={option.value}>
                    <option.icon aria-hidden />
                    {t(`settings.theme_${option.value}`)}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuSubContent>
          </DropdownMenuSub>
          <DropdownMenuSub>
            <DropdownMenuSubTrigger>
              <Languages />
              {t("settings.language")}
            </DropdownMenuSubTrigger>
            <DropdownMenuSubContent>
              <DropdownMenuRadioGroup
                value={i18n.resolvedLanguage}
                onValueChange={(value) => i18n.changeLanguage(value)}
              >
                {LANGUAGES.map((language) => (
                  <DropdownMenuRadioItem key={language.code} value={language.code}>
                    {language.name}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuSubContent>
          </DropdownMenuSub>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => logout.mutate()}>
            <LogOut />
            {t("nav.logout")}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <HideAmountsButton />
    </div>
  );
}
