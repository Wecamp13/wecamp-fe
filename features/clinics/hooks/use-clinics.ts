"use client";

import { useQuery } from "@tanstack/react-query";
import { getClinics } from "../api/clinic.api";
import type {
  ClinicListParams,
  ClinicReadOptions,
} from "../types/clinic.types";
import { clinicQueryKeys } from "./clinic-query-keys";

export function useClinics(
  params: ClinicListParams,
  options?: Pick<ClinicReadOptions, "skipAuth">,
) {
  const skipAuth = options?.skipAuth === true;

  return useQuery({
    queryKey: clinicQueryKeys.list(params, skipAuth),
    queryFn: ({ signal }) => getClinics(params, { skipAuth, signal }),
    placeholderData: (previous, query) =>
      query?.queryKey[3] === skipAuth ? previous : undefined,
  });
}
