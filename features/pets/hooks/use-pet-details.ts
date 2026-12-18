import { useQuery } from "@tanstack/react-query";
import { ApiError } from "@/lib/errors";
import { getPetById } from "../api/pet.api";

export function usePetDetails(userId: string, petId: string) {
  return useQuery({
    queryKey: ["pets", "detail", userId, petId],
    queryFn: ({ signal }) => getPetById(petId, signal),
    gcTime: 0,
    staleTime: 0,
    refetchOnWindowFocus: true,
    retry: (count, error) =>
      count < 1 && error instanceof ApiError && error.statusCode >= 500,
  });
}
