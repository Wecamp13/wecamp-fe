"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { ApiError } from "@/lib/errors";
import { getNotification, getNotifications } from "../api/notification.api";
import type { NotificationListParams } from "../types/notification.types";
import { notificationQueryKeys } from "./notification-query-keys";

const POLL_INTERVAL_MS = 60_000;
const LATEST_LIMIT = 5;

function retryServerError(count: number, error: Error): boolean {
  return count < 1 && error instanceof ApiError && error.statusCode >= 500;
}

// Shared by the bell and the Notification Center. They refresh in the background, so a
// failure must not raise a toast on every attempt.
const liveQueryOptions = {
  staleTime: 0,
  refetchInterval: POLL_INTERVAL_MS,
  refetchOnWindowFocus: true,
  retry: retryServerError,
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

// One page of the Notification Center. The previous page stays available while
// the next one loads; the caller has to remount when the account changes.
export function useNotificationList(
  viewerId: string,
  params: NotificationListParams,
) {
  return useQuery({
    ...liveQueryOptions,
    queryKey: notificationQueryKeys.list(viewerId, params),
    queryFn: ({ signal }) =>
      getNotifications(params, { signal, skipErrorToast: true }),
    placeholderData: keepPreviousData,
  });
}

// Waits for the signed-in user, whose id keeps accounts apart in the cache.
export function useNotification(userId: string | undefined, id: string) {
  return useQuery({
    queryKey: notificationQueryKeys.detail(userId ?? "", id),
    queryFn: ({ signal }) => getNotification(id, signal),
    enabled: Boolean(userId),
    retry: retryServerError,
  });
}
