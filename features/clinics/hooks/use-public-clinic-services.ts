"use client";

import { useQuery } from "@tanstack/react-query";
import { getPublicClinicServices } from "../api/clinic.api";
import { clinicQueryKeys } from "./clinic-query-keys";

export function usePublicClinicServices(
  clinicId: string,
  page: number,
  limit: number,
) {
  return useQuery({
    queryKey: clinicQueryKeys.services(clinicId, page, limit),
    queryFn: ({ signal }) =>
      getPublicClinicServices(clinicId, { page, limit }, { signal }),
    enabled: clinicId.trim().length > 0,
  });
}
