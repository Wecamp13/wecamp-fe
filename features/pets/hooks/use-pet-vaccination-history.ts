import { useQuery } from "@tanstack/react-query";
import { ApiError } from "@/lib/errors";
import { getPetVaccinationHistory } from "../api/pet.api";

const limit = 5;

export function usePetVaccinationHistory(userId: string, petId: string, page: number, open: boolean) {
  return useQuery({
    queryKey: ["pets", "vaccination-history", userId, petId, "mine", page, limit],
    queryFn: ({ signal }) => getPetVaccinationHistory(petId, page, limit, signal),
    enabled: open && Boolean(userId && petId),
    gcTime: 0,
    retry: (count, error) => count < 1 && error instanceof ApiError && error.statusCode >= 500,
  });
}
