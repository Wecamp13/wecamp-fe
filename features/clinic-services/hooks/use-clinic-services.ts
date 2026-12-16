"use client";

import { useQuery } from "@tanstack/react-query";
import { fetchClinicServices } from "../api/clinic-services-api";

export const clinicServiceKeys = {
  list: (clinicId: string) => ["clinic-services", clinicId] as const,
};

export function useClinicServices(clinicId: string) {
  return useQuery({
    queryKey: clinicServiceKeys.list(clinicId),
    queryFn: () => fetchClinicServices(clinicId),
    enabled: clinicId.trim().length > 0,
  });
}
