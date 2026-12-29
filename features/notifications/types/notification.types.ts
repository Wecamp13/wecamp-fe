import type { DataResponse } from "@/types/response/data-response.type";
import type { TableResponse } from "@/types/response/table-response.type";

export type AppointmentNotificationType =
  | "APPOINTMENT_CREATED"
  | "APPOINTMENT_CONFIRMED"
  | "APPOINTMENT_REJECTED"
  | "APPOINTMENT_CANCELLED"
  | "APPOINTMENT_COMPLETED";

export type NotificationType =
  | AppointmentNotificationType
  | "CLINIC_ANNOUNCEMENT"
  | "SYSTEM_ANNOUNCEMENT";

export interface NotificationData {
  appointment_id?: string;
  clinic_id?: string;
  clinic_name?: string;
  pet_name?: string;
  service_name?: string | null;
  appointment_date?: string;
  reason?: string;
}

export interface Notification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  data: NotificationData | null;
  is_read: boolean;
  read_at: string | null;
  created_at: string;
  // Only present when an ADMIN reads the list or the details.
  recipient?: { id: string; full_name: string; email: string };
}

// GET /api/notifications
export interface NotificationListParams {
  page?: number;
  limit?: number;
  is_read?: boolean;
  type?: NotificationType;
  user_id?: string;
}

// GET /api/notifications/:id
export type NotificationResponse = DataResponse<Notification>;

// POST /api/notifications/broadcast and /api/clinics/:clinicId/notifications.
// The server picks the recipients.
export interface BroadcastNotificationPayload {
  title: string;
  message: string;
}

// POST /api/notifications
export interface SendNotificationPayload extends BroadcastNotificationPayload {
  recipient_ids: string[];
}

export type SendNotificationResponse = DataResponse<{ created_count: number }>;

export type NotificationListResponse = TableResponse<Notification>;
export type NotificationListData = NotificationListResponse["data"];
