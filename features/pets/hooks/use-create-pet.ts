import { useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { uploadPetAvatar } from "@/features/media/api/media.api";
import { createPet } from "../api/pet.api";
import type { CreatePetPayload } from "../schemas/create-pet.schema";

export function useCreatePet(userId: string) {
  const client = useQueryClient();
  const [uploading, setUploading] = useState(false);
  // Keep a successful upload for retries of this form only.
  const uploaded = useRef<{ file: File; id: string } | null>(null);
  const mutation = useMutation({
    retry: false,
    mutationFn: async ({ values, file }: { values: CreatePetPayload; file: File | null }) => {
      if (!file) return createPet(values);
      if (uploaded.current?.file !== file) {
        setUploading(true);
        uploaded.current = { file, id: await uploadPetAvatar(file) };
        setUploading(false);
      }
      return createPet({ ...values, avatar_file_id: uploaded.current.id });
    },
    onSuccess: () => {
      uploaded.current = null;
      void client.invalidateQueries({ queryKey: ["pets", "mine", userId] });
    },
  });

  function resetUpload() {
    uploaded.current = null;
    setUploading(false);
    mutation.reset();
  }

  return { mutation, uploading, resetUpload };
}
