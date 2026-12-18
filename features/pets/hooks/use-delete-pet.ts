import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ApiError } from "@/lib/errors";
import { deletePet } from "../api/pet.api";

export function useDeletePet(userId: string, petId: string) {
  const client = useQueryClient();

  async function refreshPets() {
    const list = { queryKey: ["pets", "mine", userId] };
    const detail = { queryKey: ["pets", "detail", userId, petId], exact: true };
    await Promise.all([client.cancelQueries(list), client.cancelQueries(detail)]);
    // Active details are released on unmount by usePetDetails (gcTime: 0).
    client.removeQueries({ ...detail, type: "inactive" });
    await client.invalidateQueries(list);
  }

  return useMutation({
    mutationFn: () => deletePet(petId),
    retry: false,
    onSuccess: refreshPets,
    onError: (error) => {
      if (error instanceof ApiError && error.statusCode === 404) return refreshPets();
    },
  });
}
