import { useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { uploadPetAvatar } from "@/features/media/api/media.api";
import { ApiError } from "@/lib/errors";
import { updatePet } from "../api/pet.api";
import type { AdminPetProfile } from "../schemas/pet.schema";
import type { UpdatePetPayload } from "../schemas/update-pet.schema";

export function useUpdatePet(userId: string, petId: string) {
  return usePetUpdateMutation(petId, ["pets", "detail", userId, petId], ["pets", "mine", userId]);
}

export type PetUpdate = ReturnType<typeof usePetUpdateMutation>;

export function usePetUpdateMutation(petId: string, detail: string[], list: string[], preserveOwner = false) {
  const client = useQueryClient();
  const [uploading, setUploading] = useState(false);
  const uploaded = useRef<{ file: File; id: string } | null>(null);

  const mutation = useMutation({
    retry: false,
    mutationFn: async ({ changes, file }: { changes: UpdatePetPayload; file: File | null }) => {
      if (!file) return updatePet(petId, changes);
      if (uploaded.current?.file !== file) {
        setUploading(true);
        try {
          uploaded.current = { file, id: await uploadPetAvatar(file) };
        } catch (error) {
          if (error instanceof ApiError && [401, 403].includes(error.statusCode)) throw error;
          throw new AvatarUploadError();
        } finally {
          setUploading(false);
        }
      }
      return updatePet(petId, { ...changes, avatar_file_id: uploaded.current.id });
    },
    onSuccess: async (pet) => {
      await client.cancelQueries({ queryKey: detail, exact: true });
      // PATCH only returns pet fields. Keep the owner from the admin detail request.
      if (preserveOwner) {
        client.setQueryData<AdminPetProfile>(detail, (previous) => ({ ...previous, ...pet }));
      } else {
        client.setQueryData(detail, pet);
      }
      void client.invalidateQueries({ queryKey: list });
      uploaded.current = null;
    },
    onError: (error) => {
      if (error instanceof ApiError && error.statusCode === 404) {
        void client.invalidateQueries({ queryKey: list });
        void client.invalidateQueries({ queryKey: detail, exact: true, refetchType: "none" });
      }
    },
  });

  function resetPhoto() {
    uploaded.current = null;
    mutation.reset();
  }

  return { mutation, uploading, resetPhoto };
}

export class AvatarUploadError extends Error {}
