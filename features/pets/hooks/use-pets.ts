import { useQuery } from "@tanstack/react-query";
import { ApiError } from "@/lib/errors";
import { getMyPets } from "../api/pet.api";

export function usePets() {
  return useQuery({
    queryKey: ["pets", "mine"],
    queryFn: ({ signal }) => getMyPets(signal),
    gcTime: 0,
    staleTime: 0,
    refetchOnWindowFocus: true,
    retry: (failureCount, error) =>
      failureCount < 1 && (!(error instanceof ApiError) || error.statusCode >= 500),
  });
}
