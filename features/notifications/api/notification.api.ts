import axiosClient from "@/api/axios-client";
import type {
  NotificationListData,
  NotificationListParams,
  NotificationListResponse,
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
