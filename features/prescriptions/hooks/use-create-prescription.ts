"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { ApiError } from "@/lib/errors";
import { createPrescription } from "../api/prescription.api";
import type { CreatePrescriptionPayload } from "../schemas/prescription.schema";
import { prescriptionQueryKeys } from "./prescription-query-keys";

export function isAlreadyCreated(error: unknown): boolean {
  return error instanceof ApiError && error.statusCode === 409;
}

// The list row and the details page read the same cached prescription, so both
// are up to date afterwards.
export function useCreatePrescription(
  viewerId: string,
  medicalRecordId: string,
) {
  const queryClient = useQueryClient();
  const queryKey = prescriptionQueryKeys.detail(viewerId, medicalRecordId);

  return useMutation({
    mutationFn: (payload: CreatePrescriptionPayload) =>
      createPrescription(medicalRecordId, payload),
    onSuccess: async (prescription) => {
      // An older answer must not replace the new prescription.
      await queryClient.cancelQueries({ queryKey });
      queryClient.setQueryData(queryKey, prescription);
    },
    onError: async (error) => {
      if (isAlreadyCreated(error)) {
        await queryClient.invalidateQueries({ queryKey });
      }
    },
  });
}
