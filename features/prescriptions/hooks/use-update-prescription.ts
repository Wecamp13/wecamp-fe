"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { updatePrescription } from "../api/prescription.api";
import type { UpdatePrescriptionPayload } from "../schemas/prescription.schema";
import type { Prescription } from "../types/prescription.types";
import {
  isPrescriptionGone,
  refreshGonePrescription,
} from "./prescription-gone";
import { prescriptionQueryKeys } from "./prescription-query-keys";

// The list row and the details page read the same cached prescription, so both
// are up to date afterwards.
export function useUpdatePrescription(
  viewerId: string,
  prescription: Prescription,
) {
  const queryClient = useQueryClient();
  const queryKey = prescriptionQueryKeys.detail(
    viewerId,
    prescription.medical_record_id,
  );

  return useMutation({
    mutationFn: (payload: UpdatePrescriptionPayload) =>
      updatePrescription(prescription.id, payload),
    onSuccess: async (updated) => {
      // An older answer must not replace the updated prescription.
      await queryClient.cancelQueries({ queryKey });
      queryClient.setQueryData(queryKey, updated);
    },
    onError: (error) => {
      if (!isPrescriptionGone(error)) return;
      refreshGonePrescription(queryClient, viewerId, prescription);
    },
  });
}
