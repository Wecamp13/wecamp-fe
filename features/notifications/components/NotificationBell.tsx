"use client";

import { Bell } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/stores/use-auth-store";
import { useMarkAllNotificationsRead } from "../hooks/use-mark-notifications-read";
import {
  useLatestNotifications,
  useUnreadNotificationCount,
} from "../hooks/use-notifications";
import { getNotificationCenterPath } from "../utils/get-notification-center-path";
import { NotificationItem } from "./NotificationItem";

const MAX_BADGE_COUNT = 99;

interface NotificationBellProps {
  compact?: boolean;
}

// Renders nothing until the session is known, and for visitors.
export function NotificationBell({ compact = false }: NotificationBellProps) {
  const userId = useAuthStore((state) => state.user?.id);

  // The key closes the menu when another account signs in.
  return userId ? (
    <NotificationMenu key={userId} userId={userId} compact={compact} />
  ) : null;
}

function NotificationMenu({
  userId,
  compact,
}: {
  userId: string;
  compact: boolean;
}) {
  const t = useTranslations("notifications");
  const pathname = usePathname();
  const roles = useAuthStore((state) => state.roles);
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const { data: unread = 0, refetch } = useUnreadNotificationCount(userId);
  const markAllRead = useMarkAllNotificationsRead();

  const centerPath = getNotificationCenterPath(roles, pathname);
  const label = unread > 0 ? t("bell_unread", { count: unread }) : t("title");

  function handleOpenChange(nextOpen: boolean) {
    setOpen(nextOpen);
    // The list loads when the menu opens; the badge has to match it.
    if (nextOpen) void refetch();
  }

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            size="icon-lg"
            className={cn(
              "relative size-10 text-muted-foreground hover:text-foreground",
              compact && "size-9 sm:size-10",
            )}
            aria-label={label}
            title={label}
          >
            <Bell className="size-4" aria-hidden="true" />
            {unread > 0 && (
              <span
                aria-hidden="true"
                className="absolute top-0.5 right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] leading-none font-semibold text-primary-foreground tabular-nums"
              >
                {unread > MAX_BADGE_COUNT ? `${MAX_BADGE_COUNT}+` : unread}
              </span>
            )}
          </Button>
        }
      />

      <PopoverContent
        ref={menuRef}
        // Not on the first button: a second Enter would mark everything read.
        initialFocus={menuRef}
        align="end"
        className="w-88"
      >
        <div className="flex items-center justify-between gap-2 border-b py-2 pr-2 pl-4">
          <PopoverTitle>{t("title")}</PopoverTitle>
          <Button
            type="button"
            variant="ghost"
            size="xs"
            className="text-primary aria-disabled:pointer-events-none aria-disabled:opacity-50"
            disabled={unread === 0 || markAllRead.isPending}
            // Keeps keyboard focus here once everything is read.
            focusableWhenDisabled
            onClick={() => markAllRead.mutate()}
          >
            {t("mark_all_read")}
          </Button>
        </div>
        <LatestNotifications
          userId={userId}
          centerPath={centerPath}
          onOpen={() => setOpen(false)}
        />
        <div className="border-t p-1">
          <Link
            href={centerPath}
            onClick={() => setOpen(false)}
            className="flex min-h-10 items-center justify-center rounded-md text-sm font-medium text-primary hover:bg-accent"
          >
            {t("view_all")}
          </Link>
        </div>
      </PopoverContent>
    </Popover>
  );
}

function LatestNotifications({
  userId,
  centerPath,
  onOpen,
}: {
  userId: string;
  centerPath: string;
  onOpen: () => void;
}) {
  const t = useTranslations("notifications");
  const { data, isPending, refetch } = useLatestNotifications(userId);

  if (data?.items.length) {
    return (
      <ul className="divide-y">
        {data.items.map((notification) => (
          <li key={notification.id}>
            <NotificationItem
              notification={notification}
              canMarkRead
              href={`${centerPath}/${notification.id}`}
              onOpen={onOpen}
            />
          </li>
        ))}
      </ul>
    );
  }

  if (data) {
    return (
      <p className="px-4 py-8 text-center text-sm text-muted-foreground">
        {t("empty")}
      </p>
    );
  }

  if (isPending) {
    return (
      <div role="status" className="space-y-4 px-4 py-3">
        <span className="sr-only">{t("loading")}</span>
        {[0, 1, 2].map((row) => (
          <div key={row} className="space-y-2">
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-3 w-full" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div role="alert" className="space-y-3 px-4 py-6 text-center">
      <p className="text-sm text-muted-foreground">{t("load_error")}</p>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => void refetch()}
      >
        {t("retry")}
      </Button>
    </div>
  );
}
