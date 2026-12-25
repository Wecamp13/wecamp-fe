"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { getAssignedClinics } from "../api/clinic.api";
import type { ClinicListParams } from "../types/clinic.types";
import { clinicQueryKeys } from "./clinic-query-keys";

export function useAssignedClinics(params: ClinicListParams) {
  return useQuery({
    queryKey: clinicQueryKeys.assigned(params),
    queryFn: ({ signal }) => getAssignedClinics(params, signal),
    placeholderData: keepPreviousData,
  });
}
