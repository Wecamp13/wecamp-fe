"use client";

import { useQuery } from "@tanstack/react-query";
import { ApiError } from "@/lib/errors";
import { getNotifications } from "../api/notification.api";
import { notificationQueryKeys } from "./notification-query-keys";

const POLL_INTERVAL_MS = 60_000;
const LATEST_LIMIT = 5;

// Shared by the bell's two queries. They refresh in the background, so a
// failure must not raise a toast on every attempt.
const liveQueryOptions = {
  staleTime: 0,
  refetchInterval: POLL_INTERVAL_MS,
  refetchOnWindowFocus: true,
  retry: (count: number, error: Error) =>
    count < 1 && error instanceof ApiError && error.statusCode >= 500,
};

// `user_id` is always the signed-in user: without it an ADMIN would get the
// notifications of the whole system.
export function useUnreadNotificationCount(userId: string) {
  return useQuery({
    ...liveQueryOptions,
    queryKey: notificationQueryKeys.unreadCount(userId),
    queryFn: async ({ signal }) => {
      const { meta } = await getNotifications(
        { page: 1, limit: 1, is_read: false, user_id: userId },
        { signal, skipErrorToast: true },
      );
      return meta.total;
    },
  });
}

export function useLatestNotifications(userId: string) {
  const params = { page: 1, limit: LATEST_LIMIT, user_id: userId };

  return useQuery({
    ...liveQueryOptions,
    queryKey: notificationQueryKeys.list(userId, params),
    queryFn: ({ signal }) =>
      getNotifications(params, { signal, skipErrorToast: true }),
  });
}
