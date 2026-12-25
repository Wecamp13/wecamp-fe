"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { updateClinicStatus } from "../api/clinic.api";
import type { UpdateClinicStatusPayload } from "../types/clinic.types";

export function useUpdateClinicStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: UpdateClinicStatusPayload;
    }) => updateClinicStatus(id, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["clinics"] });
    },
  });
}
