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
  silent = false,
) {
  const t = useTranslations("notifications");
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn,
    onError: () => {
      if (silent) return;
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

// `silent` is for marking without a click: the user did not ask for it, so a
// failure shows no message and the notification just stays unread.
export function useMarkNotificationRead({ silent = false } = {}) {
  return useMarkRead((id: string) => markNotificationRead(id), silent);
}

export function useMarkAllNotificationsRead() {
  return useMarkRead<void>(() => markAllNotificationsRead());
}
