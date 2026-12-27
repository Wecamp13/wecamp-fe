"use client";

import { useFormatter, useNow, useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { useNotificationText } from "../hooks/use-notification-text";
import type { Notification } from "../types/notification.types";

const MINUTE_MS = 60_000;

export function NotificationItem({
  notification,
}: {
  notification: Notification;
}) {
  const t = useTranslations("notifications");
  const format = useFormatter();
  const now = useNow({ updateInterval: MINUTE_MS });
  const { title, message } = useNotificationText()(notification);
  const createdAt = new Date(notification.created_at);

  return (
    <article className="flex gap-3 px-4 py-3">
      <span
        aria-hidden="true"
        className={cn(
          "mt-1.5 size-2 shrink-0 rounded-full",
          !notification.is_read && "bg-primary",
        )}
      />
      <div className="min-w-0 flex-1 space-y-0.5 [overflow-wrap:anywhere]">
        <p className={cn("text-sm", !notification.is_read && "font-semibold")}>
          {!notification.is_read && (
            <span className="sr-only">{t("unread")}: </span>
          )}
          {title}
        </p>
        <p className="line-clamp-3 text-xs leading-5 text-muted-foreground">
          {message}
        </p>
        <time
          dateTime={notification.created_at}
          className="block text-xs text-muted-foreground"
        >
          {/* A server clock slightly ahead must not read as "in 5 seconds". */}
          {format.relativeTime(createdAt, createdAt > now ? createdAt : now)}
        </time>
      </div>
    </article>
  );
}
