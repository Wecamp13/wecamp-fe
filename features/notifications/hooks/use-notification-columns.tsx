"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { useTranslations } from "next-intl";
import { useMemo } from "react";

import type { DataTableFeatures } from "@/components/table/config/table-features";
import { useIsMobile } from "@/hooks/use-mobile";
import { NotificationItem } from "../components/NotificationItem";
import type { Notification } from "../types/notification.types";

type Recipient = NonNullable<Notification["recipient"]>;

interface NotificationColumnsOptions {
  viewerId: string;
  centerPath: string;
  showRecipient: boolean;
}

export function useNotificationColumns({
  viewerId,
  centerPath,
  showRecipient,
}: NotificationColumnsOptions) {
  const t = useTranslations("notifications");
  const isMobile = useIsMobile();

  // Memoized because the table renders each `cell` as a component: a new
  // function would remount every row, losing focus and the pending state.
  return useMemo(() => {
    const recipientName = ({ id, full_name }: Recipient) =>
      id === viewerId
        ? t("center.recipient_you", { name: full_name })
        : full_name;

    const columns: ColumnDef<DataTableFeatures, Notification>[] = [
      {
        id: "notification",
        header: t("center.column"),
        cell: ({ row: { original: notification } }) => {
          const { id, recipient } = notification;

          return (
            <>
              <NotificationItem
                notification={notification}
                // The API adds the recipient for an ADMIN, who can read
                // everyone's notifications but only mark their own.
                canMarkRead={!recipient || recipient.id === viewerId}
                href={`${centerPath}/${id}`}
              />
              {/* A second column does not fit on a phone. */}
              {showRecipient && isMobile && recipient && (
                <p className="pr-4 pb-3 pl-9 text-xs text-muted-foreground">
                  {t("recipient")}:{" "}
                  <span className="font-medium text-foreground">
                    {recipientName(recipient)}
                  </span>
                </p>
              )}
            </>
          );
        },
      },
    ];

    if (showRecipient && !isMobile) {
      columns.push({
        id: "recipient",
        header: t("recipient"),
        cell: ({ row: { original: { recipient } } }) =>
          recipient ? (
            <div className="min-w-40">
              <div className="font-medium">{recipientName(recipient)}</div>
              <div className="text-xs text-muted-foreground">
                {recipient.email}
              </div>
            </div>
          ) : (
            "—"
          ),
      });
    }

    return columns;
  }, [t, isMobile, viewerId, centerPath, showRecipient]);
}
