"use client";

import { Loader2 } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import type { ComponentProps } from "react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useNotificationText } from "../hooks/use-notification-text";
import type { Notification } from "../types/notification.types";
import { formatSentTime } from "../utils/format-sent-time";

interface DeleteNotificationDialogProps {
  notification: Notification | null;
  open: boolean;
  isDeleting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
  finalFocus: ComponentProps<typeof AlertDialogContent>["finalFocus"];
}

export function DeleteNotificationDialog({
  notification,
  open,
  isDeleting,
  onCancel,
  onConfirm,
  finalFocus,
}: DeleteNotificationDialogProps) {
  const t = useTranslations("notifications.delete");
  const locale = useLocale();
  const getText = useNotificationText();

  if (!notification) return null;
  const { recipient } = notification;

  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onCancel();
      }}
    >
      {/* minmax(0,1fr) keeps a long title inside the popup. */}
      <AlertDialogContent
        finalFocus={finalFocus}
        className="max-h-[calc(100dvh-2rem)] grid-cols-[minmax(0,1fr)] overflow-y-auto"
      >
        <AlertDialogHeader className="grid-cols-[minmax(0,1fr)]">
          <AlertDialogTitle>{t("title")}</AlertDialogTitle>
          <AlertDialogDescription className="wrap-anywhere">
            {t("description", {
              title: getText(notification).title,
              // The email tells apart people with the same name.
              recipient: recipient
                ? `${recipient.full_name} (${recipient.email})`
                : t("unknown_recipient"),
              // Automatic notifications often share a title and a recipient.
              time: formatSentTime(notification.created_at, locale),
            })}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isDeleting} className="h-11">
            {t("cancel")}
          </AlertDialogCancel>
          <AlertDialogAction
            type="button"
            variant="deleteBtn"
            className="h-11 aria-disabled:pointer-events-none aria-disabled:opacity-50"
            disabled={isDeleting}
            // Keeps keyboard focus inside the dialog while it waits.
            focusableWhenDisabled
            onClick={onConfirm}
          >
            {isDeleting && (
              <Loader2 className="animate-spin" aria-hidden="true" />
            )}
            {t(isDeleting ? "deleting" : "submit")}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
