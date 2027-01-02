"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { addPrescriptionItem } from "../api/prescription.api";
import type { PrescriptionItemPayload } from "../schemas/prescription.schema";
import type { Prescription } from "../types/prescription.types";
import {
  isPrescriptionGone,
  refreshGonePrescription,
} from "./prescription-gone";
import { prescriptionQueryKeys } from "./prescription-query-keys";

export function useAddPrescriptionItem(
  viewerId: string,
  prescription: Prescription,
) {
  const queryClient = useQueryClient();

  // The refreshes run in the background, so a slow one never blocks the dialog.
  return useMutation({
    mutationFn: (payload: PrescriptionItemPayload) =>
      addPrescriptionItem(prescription.id, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: prescriptionQueryKeys.itemPages(viewerId, prescription.id),
      });
    },
    onError: (error) => {
      if (!isPrescriptionGone(error)) return;
      refreshGonePrescription(queryClient, viewerId, prescription);
    },
  });
}
