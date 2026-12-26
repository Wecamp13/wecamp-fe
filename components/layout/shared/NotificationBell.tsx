"use client";

import { Bell } from "lucide-react";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/stores/use-auth-store";

interface NotificationBellProps {
  compact?: boolean;
}

export function NotificationBell({ compact = false }: NotificationBellProps) {
  const t = useTranslations("index");
  const status = useAuthStore((state) => state.status);

  if (status !== "authenticated") {
    return null;
  }

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-lg"
      className={cn(
        "relative size-10 text-muted-foreground hover:text-foreground",
        compact && "size-9 sm:size-10"
      )}
      aria-label={t("notifications")}
      title={t("notifications")}
    >
      <Bell className="size-4" aria-hidden="true" />
    </Button>
  );
}
