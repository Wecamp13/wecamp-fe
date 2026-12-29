"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { ApiError } from "@/lib/errors";
import { deletePrescription } from "../api/prescription.api";
import type { Prescription } from "../types/prescription.types";
import {
  isPrescriptionGone,
  refreshGonePrescription,
} from "./prescription-gone";
import { prescriptionQueryKeys } from "./prescription-query-keys";

// The API refuses to delete a prescription that still has medicines.
export function hasMedicines(error: unknown): boolean {
  return error instanceof ApiError && error.statusCode === 409;
}

export function useDeletePrescription(
  viewerId: string,
  prescription: Prescription,
) {
  const queryClient = useQueryClient();
  const queryKey = prescriptionQueryKeys.detail(
    viewerId,
    prescription.medical_record_id,
  );

  return useMutation({
    mutationFn: () => deletePrescription(prescription.id),
    onSuccess: async () => {
      // An older answer must not bring the deleted prescription back.
      await queryClient.cancelQueries({ queryKey });
      queryClient.setQueryData(queryKey, null);
      void queryClient.invalidateQueries({ queryKey });
    },
    onError: async (error) => {
      if (isPrescriptionGone(error)) {
        refreshGonePrescription(queryClient, viewerId, prescription);
      } else if (hasMedicines(error)) {
        // Wait, so the button is already disabled when the dialog closes.
        await queryClient.invalidateQueries({
          queryKey: prescriptionQueryKeys.itemPages(viewerId, prescription.id),
        });
      }
    },
  });
}
