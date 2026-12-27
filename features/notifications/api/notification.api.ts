import axiosClient from "@/api/axios-client";
import type {
  NotificationListData,
  NotificationListParams,
  NotificationListResponse,
  Notification,
  NotificationResponse,
} from "../types/notification.types";

// GET /api/notifications
export async function getNotifications(
  params: NotificationListParams,
  options?: { signal?: AbortSignal; skipErrorToast?: boolean },
): Promise<NotificationListData> {
  const { data } = await axiosClient.get<NotificationListResponse>(
    "/api/notifications",
    { ...options, params },
  );

  return data.data;
}

// GET /api/notifications/:id. Reading it does not mark it as read.
export async function getNotification(
  id: string,
  signal?: AbortSignal,
): Promise<Notification> {
  const { data } = await axiosClient.get<NotificationResponse>(
    `/api/notifications/${encodeURIComponent(id)}`,
    { signal, skipErrorToast: true },
  );

  return data.data;
}

// PATCH /api/notifications/:id/read. Repeating it is safe.
export async function markNotificationRead(id: string): Promise<void> {
  await axiosClient.patch(`/api/notifications/${id}/read`, undefined, {
    skipErrorToast: true,
  });
}

// PATCH /api/notifications/read-all. Only affects the signed-in user.
export async function markAllNotificationsRead(): Promise<void> {
  await axiosClient.patch("/api/notifications/read-all", undefined, {
    skipErrorToast: true,
  });
}
