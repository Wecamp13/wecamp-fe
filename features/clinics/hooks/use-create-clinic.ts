"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { createClinic } from "../api/clinic.api";

export function useCreateClinic() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createClinic,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["clinics"] });
    },
  });
}
