"use client";

import Link from "next/link";
import { useFormatter, useNow, useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { useNotificationText } from "../hooks/use-notification-text";
import type { Notification } from "../types/notification.types";
import { MarkReadButton } from "./MarkReadButton";

const MINUTE_MS = 60_000;

interface NotificationItemProps {
  notification: Notification;
  // Only the recipient may mark a notification as read, ADMIN included.
  canMarkRead?: boolean;
  // Details page. The whole item is clickable, except its own button.
  href?: string;
  onOpen?: () => void;
}

export function NotificationItem({
  notification,
  canMarkRead = false,
  href,
  onOpen,
}: NotificationItemProps) {
  const t = useTranslations("notifications");
  const format = useFormatter();
  const now = useNow({ updateInterval: MINUTE_MS });
  const { title, message } = useNotificationText()(notification);
  const createdAt = new Date(notification.created_at);

  return (
    <article
      tabIndex={-1}
      className={cn(
        "relative flex gap-3 px-4 py-3 outline-none focus-visible:bg-accent",
        href && "hover:bg-accent",
      )}
    >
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
          {href ? (
            <Link
              href={href}
              onClick={onOpen}
              className="outline-none after:absolute after:inset-0 focus-visible:after:ring-2 focus-visible:after:ring-ring focus-visible:after:ring-inset"
            >
              {title}
            </Link>
          ) : (
            title
          )}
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
      {canMarkRead && !notification.is_read && (
        <MarkReadButton notificationId={notification.id} title={title} />
      )}
    </article>
  );
}
