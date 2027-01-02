import axiosClient from "@/api/axios-client";

export const dashboardPeriods = ["7d", "30d", "90d"] as const;
export type DashboardPeriod = (typeof dashboardPeriods)[number];
export const dashboardRangeOptions = [...dashboardPeriods, "custom"] as const;
export type DashboardRangeOption = (typeof dashboardRangeOptions)[number];
export type DashboardResponsePeriod = DashboardPeriod | "custom";
export type DashboardRange =
  | { period: DashboardPeriod; from_date?: never; to_date?: never }
  | { from_date: string; to_date: string; period?: never };

function rangeParams(range: DashboardRange) {
  return "period" in range && range.period
    ? { period: range.period }
    : { from_date: range.from_date, to_date: range.to_date };
}

export const appointmentStatuses = [
  "PENDING",
  "CONFIRMED",
  "REJECTED",
  "CANCELLED",
  "COMPLETED",
] as const;
export type AppointmentStatus = (typeof appointmentStatuses)[number];

export type DashboardOverview = {
  period: DashboardResponsePeriod;
  start_date: string;
  end_date: string;
  cards: {
    appointments_total: number;
    appointments_pending: number;
    appointments_confirmed: number;
    appointments_completed: number;
    appointments_rejected: number;
    appointments_cancelled: number;
  };
};

export type AppointmentStatistics = {
  period: DashboardResponsePeriod;
  group_by: "day" | "week";
  start_date: string;
  end_date: string;
  total: number;
  by_status: Record<AppointmentStatus, number>;
  series: {
    period_start: string;
    total: number;
    by_status: Record<AppointmentStatus, number>;
  }[];
};

export type RecentAppointment = {
  id: string;
  appointment_date: string;
  status: AppointmentStatus;
  service_name: string | null;
  pet: { id: string; name: string };
  clinic: { id: string; name: string };
  created_at: string;
};

export type RecentMedicalRecord = {
  id: string;
  appointment_id: string;
  pet_id: string;
  pet_name: string;
  clinic_id: string;
  clinic_name: string;
  appointment_date: string;
  examined_at: string;
};

export type DashboardPopularServices = {
  period: DashboardResponsePeriod;
  start_date: string;
  end_date: string;
  items: {
    clinic_service_id: string | null;
    clinic_id: string;
    clinic_name: string;
    service_name: string;
    appointment_count: number;
  }[];
};

type ApiResponse<T> = {
  code: number;
  message: string;
  data: T;
};

export async function getDashboardOverview(
  range: DashboardRange,
  signal?: AbortSignal,
): Promise<DashboardOverview> {
  const { data } = await axiosClient.get<ApiResponse<DashboardOverview>>(
    "/api/dashboard/overview",
    { params: rangeParams(range), signal, skipErrorToast: true },
  );
  return data.data;
}

export async function getAppointmentStatistics(
  range: DashboardRange,
  signal?: AbortSignal,
): Promise<AppointmentStatistics> {
  const { data } = await axiosClient.get<ApiResponse<AppointmentStatistics>>(
    "/api/dashboard/appointments",
    { params: rangeParams(range), signal, skipErrorToast: true },
  );
  return data.data;
}

export async function getRecentAppointments(
  signal?: AbortSignal,
): Promise<{ items: RecentAppointment[] }> {
  const { data } = await axiosClient.get<ApiResponse<{ items: RecentAppointment[] }>>(
    "/api/dashboard/recent-appointments",
    { signal, skipErrorToast: true },
  );
  return data.data;
}

export async function getRecentMedicalRecords(
  signal?: AbortSignal,
): Promise<{ items: RecentMedicalRecord[] }> {
  const { data } = await axiosClient.get<ApiResponse<{ items: RecentMedicalRecord[] }>>(
    "/api/dashboard/recent-medical-records",
    { signal, skipErrorToast: true },
  );
  return data.data;
}

export async function getDashboardPopularServices(
  range: DashboardRange,
  signal?: AbortSignal,
): Promise<DashboardPopularServices> {
  const { data } = await axiosClient.get<ApiResponse<DashboardPopularServices>>(
    "/api/dashboard/popular-services",
    { params: rangeParams(range), signal, skipErrorToast: true },
  );
  return data.data;
}
