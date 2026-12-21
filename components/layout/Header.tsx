"use client";

import {
  Bell,
  ChevronsUpDown,
  LogOut,
  Moon,
  Settings,
  Sun,
  User,
} from "lucide-react";
import { CircleFlag } from "react-circle-flags";
import { useTheme } from "next-themes";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useTransition } from "react";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { useLangStore } from "@/stores/use-lang-store";

interface HeaderProps {
  title?: string;
  showSidebar?: boolean;
}

export function DashboardHeader({
  title = "Workspace",
  showSidebar = true,
}: HeaderProps = {}) {
  const router = useRouter();
  const t = useTranslations("index");

  const [isSwitchingLocale, startLocaleSwitch] = useTransition();

  const { resolvedTheme, setTheme } = useTheme();

  const language = useLangStore((state) => state.language);
  const changeLang = useLangStore((state) => state.changeLang);

  const nextLocale = language === "vi" ? "en" : "vi";

  const nextLocaleLabel =
    nextLocale === "vi" ? t("language_vietnamese") : t("language_english");

  function handleToggleLang() {
    if (isSwitchingLocale) return;

    changeLang(nextLocale);

    startLocaleSwitch(() => {
      router.refresh();
    });
  }

  return (
    <header className="flex h-14 shrink-0 items-center justify-between gap-4 border-b bg-background px-4">
      {/* Left */}
      <div className="flex min-w-0 items-center gap-2">
        {showSidebar && (
          <>
            <SidebarTrigger />
            <div className="hidden h-5 w-px bg-border sm:block" />
          </>
        )}

        <span className="truncate text-sm font-medium">{title}</span>
      </div>

      {/* Right */}
      <div className="flex shrink-0 items-center gap-1">
        {/* Notifications */}
        <Button
          type="button"
          variant="ghost"
          size="icon-lg"
          className="relative size-10 text-muted-foreground hover:text-foreground"
          aria-label={t("notifications")}
          title={t("notifications")}
        >
          <Bell className="size-4" aria-hidden="true" />
        </Button>

        {/* Theme Toggle */}
        <Button
          type="button"
          variant="ghost"
          size="icon-lg"
          className="relative size-10 text-muted-foreground hover:text-foreground"
          aria-label={t("toggle_theme")}
          title={t("toggle_theme")}
          onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
        >
          <Sun className="size-4 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />

          <Moon className="absolute size-4 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
        </Button>

        <span aria-hidden="true" className="mx-0.5 h-5 w-px bg-border" />

        {/* Language Toggle */}
        <Button
          type="button"
          variant="ghost"
          disabled={isSwitchingLocale}
          className="h-10 gap-2 px-2.5 text-muted-foreground hover:text-foreground"
          aria-label={t("switch_language_to", {
            language: nextLocaleLabel,
          })}
          title={t("switch_language_to", {
            language: nextLocaleLabel,
          })}
          onClick={handleToggleLang}
        >
          <CircleFlag
            countryCode={language === "vi" ? "vn" : "gb"}
            className="size-4 shrink-0"
            aria-hidden="true"
          />

          <span className="text-xs font-semibold uppercase tracking-wide">
            {language}
          </span>
        </Button>

        <span aria-hidden="true" className="mx-0.5 h-5 w-px bg-border" />

        {/* Account */}
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                type="button"
                variant="ghost"
                className="h-10 gap-2 px-1.5 sm:pr-3"
                aria-label="Account menu"
              >
                <Avatar size="sm" className="size-7">
                  <AvatarFallback className="bg-muted text-xs font-semibold">
                    U
                  </AvatarFallback>
                </Avatar>

                <span className="hidden max-w-36 truncate text-sm font-semibold sm:inline">
                  User
                </span>

                <ChevronsUpDown className="hidden size-4 text-muted-foreground sm:inline" />
              </Button>
            }
          />

          <DropdownMenuContent
            side="bottom"
            align="end"
            className="w-64 min-w-64"
          >
            {/* User Information */}
            <DropdownMenuGroup>
              <DropdownMenuLabel className="space-y-1 px-2 py-2">
                <span className="block truncate text-sm font-semibold text-foreground">
                  User
                </span>

                <span className="block truncate text-xs font-normal text-muted-foreground">
                  user@example.com
                </span>

                <span className="flex flex-wrap gap-1 pt-1">
                  <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                    CUSTOMER
                  </span>
                </span>
              </DropdownMenuLabel>
            </DropdownMenuGroup>

            <DropdownMenuSeparator />

            {/* Account Actions */}
            <DropdownMenuGroup>
              <DropdownMenuItem>
                <User className="size-4" />
                Profile
              </DropdownMenuItem>

              <DropdownMenuItem>
                <Settings className="size-4" />
                Change password
              </DropdownMenuItem>
            </DropdownMenuGroup>

            <DropdownMenuSeparator />

            {/* Logout */}
            <DropdownMenuItem variant="destructive">
              <LogOut className="size-4" />
              Logout
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
