"use client";

import { useQuery } from "@tanstack/react-query";
import {
  getAppointmentStatistics,
  getDashboardOverview,
  getDashboardPopularServices,
  getRecentAppointments,
  getRecentMedicalRecords,
  type DashboardRange,
} from "../api/dashboard-api";

function rangeKey(range: DashboardRange): string {
  return "period" in range && range.period
    ? range.period
    : `custom:${range.from_date}:${range.to_date}`;
}

export const dashboardQueryKeys = {
  overview: (range: DashboardRange) => ["dashboard", "overview", rangeKey(range)],
  appointments: (range: DashboardRange) => ["dashboard", "appointments", rangeKey(range)],
  recentAppointments: () => ["dashboard", "recent-appointments"],
  recentMedicalRecords: () => ["dashboard", "recent-medical-records"],
  popularServices: (range: DashboardRange) => ["dashboard", "popular-services", rangeKey(range)],
};

export function useDashboard(
  range: DashboardRange,
  includePopularServices = false,
) {
  const overview = useQuery({
    queryKey: dashboardQueryKeys.overview(range),
    queryFn: ({ signal }) => getDashboardOverview(range, signal),
    retry: false,
  });
  const appointments = useQuery({
    queryKey: dashboardQueryKeys.appointments(range),
    queryFn: ({ signal }) => getAppointmentStatistics(range, signal),
    retry: false,
  });
  const recentAppointments = useQuery({
    queryKey: dashboardQueryKeys.recentAppointments(),
    queryFn: ({ signal }) => getRecentAppointments(signal),
    retry: false,
  });
  const recentMedicalRecords = useQuery({
    queryKey: dashboardQueryKeys.recentMedicalRecords(),
    queryFn: ({ signal }) => getRecentMedicalRecords(signal),
    retry: false,
  });
  const popularServices = useQuery({
    queryKey: dashboardQueryKeys.popularServices(range),
    queryFn: ({ signal }) => getDashboardPopularServices(range, signal),
    enabled: includePopularServices,
    retry: false,
  });

  return {
    overview,
    appointments,
    recentAppointments,
    recentMedicalRecords,
    popularServices,
  };
}
