"use client";

import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useEffect } from "react";

import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ApiError } from "@/lib/errors";
import type { PortalKey } from "@/lib/portal";
import { useAuthStore } from "@/stores/use-auth-store";
import { useMarkNotificationRead } from "../hooks/use-mark-notifications-read";
import { useNotificationText } from "../hooks/use-notification-text";
import { useNotification } from "../hooks/use-notifications";
import type { Notification } from "../types/notification.types";
import { getAppointmentPath } from "../utils/get-appointment-path";

// 400 is a malformed id in the address. 404 also covers another user's
// notification, which the API does not tell apart from a missing one.
function isNotFound(error: Error | null): boolean {
  return (
    error instanceof ApiError &&
    (error.statusCode === 400 || error.statusCode === 404)
  );
}

export function NotificationDetails({ portal }: { portal: PortalKey }) {
  const t = useTranslations("notifications");
  const { id } = useParams<{ id: string }>();
  const userId = useAuthStore((state) => state.user?.id);
  const { data, error, isFetching, refetch } = useNotification(userId, id);

  // Before `data`: a notification deleted while it is open is still cached.
  if (isNotFound(error)) {
    return (
      <div role="alert" className="mx-auto w-full max-w-2xl space-y-1 py-8">
        <h1 className="text-xl font-semibold">{t("not_found")}</h1>
        <p className="text-sm text-muted-foreground">{t("not_found_hint")}</p>
      </div>
    );
  }

  if (userId && data) {
    return (
      <NotificationContent
        key={data.id}
        notification={data}
        userId={userId}
        portal={portal}
      />
    );
  }

  if (error) {
    return (
      <div role="alert" className="mx-auto w-full max-w-2xl space-y-3 py-8">
        <p className="text-sm text-muted-foreground">
          {t("details_load_error")}
        </p>
        <Button
          type="button"
          variant="outline"
          disabled={isFetching}
          onClick={() => void refetch()}
        >
          {t("retry")}
        </Button>
      </div>
    );
  }

  return (
    <div role="status" className="mx-auto w-full max-w-2xl space-y-4 py-8">
      <span className="sr-only">{t("details_loading")}</span>
      <Skeleton className="h-7 w-2/3" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-1/2" />
    </div>
  );
}

function NotificationContent({
  notification,
  userId,
  portal,
}: {
  notification: Notification;
  userId: string;
  portal: PortalKey;
}) {
  const t = useTranslations("notifications");
  const locale = useLocale();
  const roles = useAuthStore((state) => state.roles);
  const queryClient = useQueryClient();
  const { mutate: markRead } = useMarkNotificationRead({ silent: true });
  const { title, message } = useNotificationText()(notification);
  const { id, type, data, recipient, is_read, created_at } = notification;

  // An ADMIN can open everyone's notifications but only mark their own.
  const isRecipient = !recipient || recipient.id === userId;
  const shouldMarkRead = isRecipient && !is_read;

  useEffect(() => {
    if (shouldMarkRead) markRead(id);
  }, [id, markRead, shouldMarkRead]);

  const info = [
    [t("clinic"), data?.clinic_name],
    [t("service"), data?.service_name],
    [
      t("received"),
      new Date(created_at).toLocaleString(locale, {
        dateStyle: "medium",
        timeStyle: "short",
      }),
    ],
    [
      t("recipient"),
      !isRecipient && `${recipient.full_name} (${recipient.email})`,
    ],
  ] as const;

  return (
    <article className="mx-auto w-full max-w-2xl space-y-6 rounded-xl border bg-card p-6 [overflow-wrap:anywhere]">
      <h1 className="text-2xl font-semibold">{title}</h1>
      <p className="leading-7 whitespace-pre-wrap">{message}</p>
      <dl className="grid gap-4 border-t pt-6 sm:grid-cols-2">
        {info.map(
          ([label, value]) =>
            value && (
              <div key={label}>
                <dt className="text-sm text-muted-foreground">{label}</dt>
                <dd className="mt-1 text-sm font-medium">{value}</dd>
              </div>
            ),
        )}
      </dl>
      {data?.appointment_id && (
        <Link
          href={getAppointmentPath(data.appointment_id, type, roles, portal)}
          className={buttonVariants({ size: "lg" })}
          // The appointment may have changed since it was last viewed.
          onClick={() =>
            void queryClient.invalidateQueries({ queryKey: ["appointments"] })
          }
        >
          {t("view_appointment")}
        </Link>
      )}
    </article>
  );
}
