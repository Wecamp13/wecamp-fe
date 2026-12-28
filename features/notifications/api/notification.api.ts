import axiosClient from "@/api/axios-client";
import { ApiError } from "@/lib/errors";
import type {
  BroadcastNotificationPayload,
  NotificationListData,
  NotificationListParams,
  NotificationListResponse,
  Notification,
  NotificationResponse,
  SendNotificationPayload,
  SendNotificationResponse,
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

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

// DELETE /api/notifications/:id. ADMIN only, and it cannot be undone. The same
// address without an id deletes the notifications of every user, and an id such
// as "" or "." leads there, so anything but a UUID is refused before sending.
export async function deleteNotification(id: string): Promise<void> {
  if (!UUID.test(id)) throw new ApiError("Invalid notification id", 400);

  await axiosClient.delete(`/api/notifications/${id}`, {
    skipErrorToast: true,
  });
}

// POST /api/notifications. Nobody is notified unless every recipient is valid.
// Each call sends again, so it must never be repeated automatically.
export async function sendNotification(
  payload: SendNotificationPayload,
): Promise<number> {
  const { data } = await axiosClient.post<SendNotificationResponse>(
    "/api/notifications",
    payload,
    { skipErrorToast: true },
  );

  return data.data.created_count;
}

// POST /api/notifications/broadcast. Reaches every active user, the sender
// included. Each call sends again.
export async function broadcastNotification(
  payload: BroadcastNotificationPayload,
): Promise<number> {
  const { data } = await axiosClient.post<SendNotificationResponse>(
    "/api/notifications/broadcast",
    payload,
    { skipErrorToast: true },
  );

  return data.data.created_count;
}

// POST /api/clinics/:clinicId/notifications. Reaches every customer of the
// clinic: zero when it has none yet. Each call sends again.
export async function sendClinicNotification(
  clinicId: string,
  payload: BroadcastNotificationPayload,
): Promise<number> {
  const { data } = await axiosClient.post<SendNotificationResponse>(
    `/api/clinics/${encodeURIComponent(clinicId)}/notifications`,
    payload,
    { skipErrorToast: true },
  );

  return data.data.created_count;
}
