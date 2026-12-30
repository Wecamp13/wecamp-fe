"use client";

import { useQuery } from "@tanstack/react-query";
import { ApiError } from "@/lib/errors";
import { getPublicClinicService } from "../api/clinic.api";
import { clinicQueryKeys } from "./clinic-query-keys";

export function usePublicClinicService(clinicId: string, serviceId: string) {
  return useQuery({
    queryKey: clinicQueryKeys.service(clinicId, serviceId),
    queryFn: ({ signal }) =>
      getPublicClinicService(clinicId, serviceId, { signal }),
    enabled: Boolean(clinicId && serviceId),
    retry: (count, error) =>
      count < 1 && error instanceof ApiError && error.statusCode >= 500,
  });
}
