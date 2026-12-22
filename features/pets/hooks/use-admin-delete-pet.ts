import { useMutation, useQueryClient } from "@tanstack/react-query";
import { deletePet } from "../api/pet.api";

export function useAdminDeletePet(userId: string) {
  const client = useQueryClient();
  const list = { queryKey: ["pets", "admin", userId, "list"] };
  const deletion = useMutation({
    mutationFn: deletePet,
    retry: false,
    onSuccess: async (_, petId) => {
      const detail = { queryKey: ["pets", "admin", userId, "detail", petId], exact: true };
      await Promise.all([client.cancelQueries(list), client.cancelQueries(detail)]);
      // Mounted details are removed when their route unmounts (gcTime: 0).
      client.removeQueries({ ...detail, type: "inactive" });
      void client.invalidateQueries(list);
    },
  });

  return deletion;
}
