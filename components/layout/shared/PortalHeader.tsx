"use client";

import { useSelectedLayoutSegment } from "next/navigation";
import { useTranslations } from "next-intl";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { AccountDropdown } from "@/components/layout/shared/AccountDropdown";
import { LanguageSwitcher } from "@/components/layout/shared/LanguageSwitcher";
import { ThemeToggle } from "@/components/layout/shared/ThemeToggle";
import { NotificationBell } from "@/features/notifications/components/NotificationBell";

type Portal = "admin" | "clinic-admin";

interface PortalHeaderProps {
  portal: Portal;
  title: string;
}

export function PortalHeader({ title }: PortalHeaderProps) {
  const segment = useSelectedLayoutSegment();
  const t = useTranslations("index.sidebar");
  const tab = segment?.replaceAll("-", "_");
  const heading = tab && t.has(tab) ? t(tab) : title;

  return (
    <header className="flex h-14 shrink-0 items-center justify-between gap-4 border-b bg-background px-4">
      <div className="flex min-w-0 items-center gap-2">
        <SidebarTrigger />
        <div className="hidden h-5 w-px bg-border sm:block" />
        <span className="truncate text-sm font-medium text-primary">
          {heading}
        </span>
      </div>

      <div className="flex shrink-0 items-center gap-1">
        <NotificationBell />
        <ThemeToggle />
        <LanguageSwitcher />

        <span aria-hidden="true" className="mx-0.5 h-5 w-px bg-border" />

        <AccountDropdown />
      </div>
    </header>
  );
}
