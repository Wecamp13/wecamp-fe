"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { updateClinic } from "../api/clinic.api";
import type { UpdateClinicPayload } from "../types/clinic.types";

export function useUpdateClinic() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: UpdateClinicPayload;
    }) => updateClinic(id, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["clinics"] });
    },
  });
}
