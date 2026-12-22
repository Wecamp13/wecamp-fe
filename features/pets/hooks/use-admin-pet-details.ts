import { useQuery } from "@tanstack/react-query";
import { ApiError } from "@/lib/errors";
import { getAdminPetById } from "../api/pet.api";

export function useAdminPetDetails(userId: string, petId: string, checking: boolean) {
  return useQuery({
    queryKey: ["pets", "admin", userId, "detail", petId],
    queryFn: ({ signal }) => getAdminPetById(petId, signal),
    enabled: !checking,
    gcTime: 0,
    staleTime: 0,
    refetchOnWindowFocus: true,
    retry: (count, error) => count < 1 && error instanceof ApiError && error.statusCode >= 500,
  });
}
