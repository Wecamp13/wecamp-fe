"use client";

import { Check } from "lucide-react";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import { useMarkNotificationRead } from "../hooks/use-mark-notifications-read";

export function MarkReadButton({
  notificationId,
  title,
}: {
  notificationId: string;
  title: string;
}) {
  const t = useTranslations("notifications");
  const { mutate, isPending } = useMarkNotificationRead();

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-sm"
      className="relative z-10 -mt-1.5 -mr-2 shrink-0 text-muted-foreground"
      aria-label={t("mark_read_label", { title })}
      title={t("mark_read")}
      disabled={isPending}
      onClick={(event) => {
        // The button goes away once the notification is read, so keyboard
        // focus moves to the notification instead of being lost.
        event.currentTarget.closest("article")?.focus();
        mutate(notificationId);
      }}
    >
      <Check aria-hidden="true" />
    </Button>
  );
}
