import { usePetUpdateMutation } from "./use-update-pet";

export function useUpdateAdminPet(userId: string, petId: string) {
  return usePetUpdateMutation(
    petId,
    ["pets", "admin", userId, "detail", petId],
    ["pets", "admin", userId, "list"],
    true,
  );
}
