import axiosClient from "@/api/axios-client";
import type { AppointmentRequest } from "../schemas/create-appointment.schema";

export const colors = {
  PENDING: "bg-[#fff0c9] text-[#654000]",
  CONFIRMED: "bg-emerald-100 text-emerald-900",
  REJECTED: "bg-[#fbe8ec] text-[#87283c]",
  CANCELLED: "bg-[#f0edf2] text-[#504858]",
  COMPLETED: "bg-[#e0edf2] text-[#2c456f]",
};
export type Status = keyof typeof colors;
export type Action = "approve" | "reject" | "cancel" | "complete";
type Person = { id: string; full_name: string };
type Ref = { id: string; name: string };
export type Visit = {
  id: string;
  status: Status;
  appointment_date: string;
  pet: Ref;
  clinic: Ref;
  clinic_service: Ref | null;
  requested_by: Person;
  reviewed_by: Person | null;
  reviewed_at: string | null;
  service_name_snapshot: string | null;
  service_price_snapshot: number | null;
  service_duration_snapshot: number | null;
  symptoms: string | null;
  notes: string | null;
  rejection_reason: string | null;
  cancellation_reason: string | null;
};
type Event = {
  id: string;
  old_status: Status | null;
  new_status: Status;
  changed_by: Person;
  created_at: string;
  reason: string | null;
};
const path = "/api/appointments";
async function read<T>(suffix: string, signal: AbortSignal) {
  const response = await axiosClient.get<{ data: T }>(path + suffix, {
    signal,
  });
  return response.data.data;
}
export const visits = {
  list: (params: string, signal: AbortSignal) =>
    read<{ items: Visit[]; meta: { total: number } }>("?" + params, signal),
  get: (id: string, signal: AbortSignal) => read<Visit>("/" + id, signal),
  history: (id: string, signal: AbortSignal) =>
    read<Event[]>("/" + id + "/status-history", signal),
  act: (id: string, action: Action, reason?: string) =>
    axiosClient.post(
      path + "/" + id + "/" + action,
      reason ? { reason } : undefined,
    ),
  edit: (
    id: string,
    changes: Partial<
      Omit<AppointmentRequest, "clinic_id" | "notes" | "symptoms">
    > & { notes?: string | null; symptoms?: string | null },
  ) => axiosClient.patch(path + "/" + id, changes),
};
