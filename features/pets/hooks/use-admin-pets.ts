import { hashKey, useQuery } from "@tanstack/react-query";
import { ApiError } from "@/lib/errors";
import { getAdminPets } from "../api/pet.api";
import type { AdminPetListParams } from "../types/pet.types";

export function useAdminPets(userId: string, params: AdminPetListParams, checking: boolean) {
  const { page, ...filters } = params;
  const scope = ["pets", "admin", userId, "list", filters] as const;
  return useQuery({
    queryKey: [...scope, page],
    queryFn: ({ signal }) => getAdminPets(params, signal),
    enabled: Boolean(userId) && !checking,
    gcTime: 0,
    staleTime: 0,
    refetchOnWindowFocus: true,
    placeholderData: (previous, query) =>
      query && hashKey(query.queryKey.slice(0, -1)) === hashKey(scope) ? previous : undefined,
    retry: (count, error) =>
      count < 1 && error instanceof ApiError && error.statusCode >= 500,
  });
}
