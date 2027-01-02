"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import {
  broadcastNotification,
  sendNotification,
} from "../api/notification.api";
import type { SendNotificationValues } from "../schemas/send-notification.schema";
import { notificationQueryKeys } from "./notification-query-keys";

// Resolves with the number of people who were notified.
export function useSendNotification() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      title,
      message,
      audience,
      recipients,
    }: SendNotificationValues) =>
      audience === "everyone"
        ? broadcastNotification({ title, message })
        : sendNotification({
            title,
            message,
            recipient_ids: recipients.map(({ id }) => id),
          }),
    // Every request that arrives sends again.
    retry: false,
    // By default a notification confirmed without a connection waits, and leaves
    // by itself later, when the user may be elsewhere or signed out.
    networkMode: "always",
    // The sender may be a recipient. Also after a failure, because a request
    // that got no answer may still have been carried out.
    onSettled: () => {
      void queryClient.invalidateQueries({
        queryKey: notificationQueryKeys.all,
      });
    },
  });
}
