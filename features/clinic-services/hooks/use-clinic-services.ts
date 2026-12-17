"use client";

import { useQuery } from "@tanstack/react-query";
import {
  fetchClinicServiceDetails,
  fetchClinicServices,
} from "../api/clinic-services-api";

export const clinicServiceKeys = {
  list: (clinicId: string, page: number, limit: number) =>
    ["clinic-services", clinicId, page, limit] as const,
  detail: (clinicId: string, serviceId: string) =>
    ["clinic-services", clinicId, "detail", serviceId] as const,
};

export function useClinicServices(
  clinicId: string,
  page: number,
  limit: number,
) {
  return useQuery({
    queryKey: clinicServiceKeys.list(clinicId, page, limit),
    queryFn: () => fetchClinicServices(clinicId, page, limit),
    enabled: clinicId.trim().length > 0,
  });
}

export function useClinicServiceDetails(
  clinicId: string,
  serviceId: string,
) {
  return useQuery({
    queryKey: clinicServiceKeys.detail(clinicId, serviceId),
    queryFn: () => fetchClinicServiceDetails(clinicId, serviceId),
    enabled: clinicId.trim().length > 0 && serviceId.trim().length > 0,
  });
}
