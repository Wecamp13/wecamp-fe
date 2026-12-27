"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";

import { toast } from "@/components/ui/toast";
import {
  markAllNotificationsRead,
  markNotificationRead,
} from "../api/notification.api";
import { notificationQueryKeys } from "./notification-query-keys";

// Nothing changes on screen until the server has answered, so a failure keeps
// the previous state. Every list and the badge are then refetched together,
// also after a failure: the request may have reached the server, or the
// notification may no longer exist.
function useMarkRead<TVariables>(
  mutationFn: (variables: TVariables) => Promise<void>,
) {
  const t = useTranslations("notifications");
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn,
    onError: () => {
      toast.add({
        type: "error",
        description: t("mark_read_error"),
        priority: "high",
      });
    },
    // Returned so that the action stays pending until the new state is shown.
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: notificationQueryKeys.all }),
  });
}

export function useMarkNotificationRead() {
  return useMarkRead((id: string) => markNotificationRead(id));
}

export function useMarkAllNotificationsRead() {
  return useMarkRead<void>(() => markAllNotificationsRead());
}
