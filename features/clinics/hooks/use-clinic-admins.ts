"use client";

import { useQuery } from "@tanstack/react-query";
import { ApiError } from "@/lib/errors";
import { getClinicAdmins } from "../api/clinic.api";
import type { ClinicAdminListParams } from "../types/clinic.types";
import { clinicQueryKeys } from "./clinic-query-keys";

export function useClinicAdmins(
  clinicId: string,
  params: ClinicAdminListParams,
) {
  return useQuery({
    queryKey: clinicQueryKeys.admins(clinicId, params),
    queryFn: ({ signal }) => getClinicAdmins(clinicId, params, { signal }),
    enabled: Boolean(clinicId),
    retry: (count, error) =>
      count < 1 && error instanceof ApiError && error.statusCode >= 500,
    placeholderData: (previous, query) =>
      query?.queryKey[2] === clinicId ? previous : undefined,
  });
}
