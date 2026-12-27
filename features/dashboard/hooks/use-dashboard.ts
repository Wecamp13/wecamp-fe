"use client";

import { useQuery } from "@tanstack/react-query";
import {
  getAppointmentStatistics,
  getDashboardOverview,
  getDashboardPopularServices,
  getRecentAppointments,
  getRecentMedicalRecords,
  type DashboardPeriod,
} from "../api/dashboard-api";

export const dashboardQueryKeys = {
  overview: (period: DashboardPeriod) => ["dashboard", "overview", period],
  appointments: (period: DashboardPeriod) => ["dashboard", "appointments", period],
  recentAppointments: () => ["dashboard", "recent-appointments"],
  recentMedicalRecords: () => ["dashboard", "recent-medical-records"],
  popularServices: (period: DashboardPeriod) => ["dashboard", "popular-services", period],
};

export function useDashboard(
  period: DashboardPeriod,
  includePopularServices = false,
) {
  const overview = useQuery({
    queryKey: dashboardQueryKeys.overview(period),
    queryFn: ({ signal }) => getDashboardOverview(period, signal),
    retry: false,
  });
  const appointments = useQuery({
    queryKey: dashboardQueryKeys.appointments(period),
    queryFn: ({ signal }) => getAppointmentStatistics(period, signal),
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
    queryKey: dashboardQueryKeys.popularServices(period),
    queryFn: ({ signal }) => getDashboardPopularServices(period, signal),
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
