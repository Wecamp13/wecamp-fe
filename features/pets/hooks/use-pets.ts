import { useQuery } from "@tanstack/react-query";
import { ApiError } from "@/lib/errors";
import { getMyPets } from "../api/pet.api";
import type { PetListParams } from "../types/pet.types";

export function usePets(userId: string, params: PetListParams) {
  const { page, limit, search } = params;
  return useQuery({
    queryKey: ["pets", "mine", userId, search, limit, page],
    queryFn: ({ signal }) => getMyPets(params, signal),
    enabled: Boolean(userId),
    gcTime: 0,
    staleTime: 0,
    refetchOnWindowFocus: true,
    placeholderData: (previous, query) => {
      const key = query?.queryKey;
      return key?.[2] === userId && key[3] === search && key[4] === limit
        ? previous
        : undefined;
    },
    retry: (count, error) =>
      count < 1 && error instanceof ApiError && error.statusCode >= 500,
  });
}
