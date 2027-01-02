import { useQuery } from "@tanstack/react-query";
import { ApiError } from "@/lib/errors";
import { getVaccinationById } from "../api/vaccination.api";
import type { VaccinationScope } from "../types/vaccination.types";

export function useVaccinationDetails(userId: string, scope: VaccinationScope, id: string) {
  return useQuery({
    enabled: Boolean(userId && id),
    queryKey: ["vaccinations", "detail", userId, scope, id],
    queryFn: ({ signal }) => getVaccinationById(id, scope, signal),
    gcTime: 0,
    staleTime: 0,
    retry: (count, error) => count < 1 && error instanceof ApiError && error.statusCode >= 500,
  });
}
