"use client";

import { useQuery } from "@tanstack/react-query";

import { getAssignedClinics } from "@/features/clinics/api/clinic.api";
import { clinicQueryKeys } from "@/features/clinics/hooks/clinic-query-keys";
import type { ClinicListParams } from "@/features/clinics/types/clinic.types";

// The start of every key made by `clinicQueryKeys.assigned`.
export const ASSIGNED_CLINICS_KEY = ["clinics", "assigned"] as const;

const EVERY_CLINIC: ClinicListParams = {
  page: 1,
  limit: -1,
  sort_by: "name",
  sort_order: "ASC",
};

// Every clinic the user may send for. The viewer's id is part of the key, so
// one account never sees the clinics of the previous one.
export function useSenderClinics(viewerId: string) {
  return useQuery({
    queryKey: [...clinicQueryKeys.assigned(EVERY_CLINIC), viewerId],
    queryFn: ({ signal }) => getAssignedClinics(EVERY_CLINIC, signal),
    select: ({ items }) => items,
    // Assignments and statuses are changed by someone else, so look again
    // whenever the page is opened.
    staleTime: 0,
  });
}
