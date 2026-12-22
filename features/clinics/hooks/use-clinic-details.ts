"use client";

import { useQuery } from "@tanstack/react-query";
import { ApiError } from "@/lib/errors";
import { getClinicById } from "../api/clinic.api";
import type { ClinicReadOptions } from "../types/clinic.types";
import { clinicQueryKeys } from "./clinic-query-keys";

export function useClinicDetails(
  id: string,
  options?: Pick<ClinicReadOptions, "skipAuth">,
) {
  const skipAuth = options?.skipAuth === true;

  return useQuery({
    queryKey: clinicQueryKeys.detail(id, skipAuth),
    queryFn: ({ signal }) => getClinicById(id, { skipAuth, signal }),
    enabled: Boolean(id),
    retry: (count, error) =>
      count < 1 && error instanceof ApiError && error.statusCode >= 500,
  });
}
