import type { NotificationListParams } from "../types/notification.types";

// The viewer's id is part of every key, so one account never reads another
// account's cached notifications. Invalidate `all` to refresh lists and badge.
export const notificationQueryKeys = {
  all: ["notifications"] as const,
  lists: (viewerId: string) => ["notifications", viewerId, "list"] as const,
  list: (viewerId: string, params: NotificationListParams) =>
    ["notifications", viewerId, "list", params] as const,
  detail: (viewerId: string, id: string) =>
    ["notifications", viewerId, "detail", id] as const,
  unreadCount: (viewerId: string) =>
    ["notifications", viewerId, "unread-count"] as const,
};
