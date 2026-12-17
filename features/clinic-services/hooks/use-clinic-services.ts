"use client";

import { useQuery } from "@tanstack/react-query";
import { fetchClinicServices } from "../api/clinic-services-api";

export const clinicServiceKeys = {
  list: (clinicId: string, page: number, limit: number) =>
    ["clinic-services", clinicId, page, limit] as const,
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
