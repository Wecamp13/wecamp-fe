"use client";

import { Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useNotificationText } from "../hooks/use-notification-text";
import type { Notification } from "../types/notification.types";
import { getDeleteButtonId } from "../utils/get-delete-button-id";

export function DeleteNotificationButton({
  notification,
  onDelete,
  className,
}: {
  notification: Notification;
  onDelete: (notification: Notification) => void;
  className?: string;
}) {
  const t = useTranslations("notifications.delete");
  const { title } = useNotificationText()(notification);

  return (
    <Button
      id={getDeleteButtonId(notification.id)}
      type="button"
      variant="ghost"
      size="icon"
      className={cn(
        "h-8 w-8 text-destructive hover:bg-destructive/10 hover:text-destructive",
        className,
      )}
      // A notification sent to many people has one row per person.
      aria-label={t("label", {
        title,
        recipient:
          notification.recipient?.full_name ?? t("unknown_recipient"),
      })}
      title={t("submit")}
      onClick={() => onDelete(notification)}
    >
      <Trash2 aria-hidden="true" className="h-4 w-4" />
    </Button>
  );
}
