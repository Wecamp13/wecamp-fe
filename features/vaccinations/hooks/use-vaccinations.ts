import { useQuery } from "@tanstack/react-query";
import { ApiError } from "@/lib/errors";
import { getVaccinations } from "../api/vaccination.api";
import type { ListParams } from "../types/vaccination.types";

export function useVaccinations(userId: string, params: ListParams) {
  return useQuery({
    queryKey: ["vaccinations", "list", userId, params],
    queryFn: ({ signal }) => getVaccinations(params, signal),
    gcTime: 0,
    staleTime: 0,
    retry: (count, error) => count < 1 && error instanceof ApiError && error.statusCode >= 500,
  });
}
