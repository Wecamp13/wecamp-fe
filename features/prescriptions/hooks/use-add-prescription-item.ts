"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { ApiError } from "@/lib/errors";
import { addPrescriptionItem } from "../api/prescription.api";
import type { PrescriptionItemPayload } from "../schemas/prescription.schema";
import type { Prescription } from "../types/prescription.types";
import { prescriptionQueryKeys } from "./prescription-query-keys";

export function isPrescriptionGone(error: unknown): boolean {
  return error instanceof ApiError && error.statusCode === 404;
}

export function useAddPrescriptionItem(
  viewerId: string,
  { id, medical_record_id }: Prescription,
) {
  const queryClient = useQueryClient();

  // The refreshes run in the background, so a slow one never blocks the dialog.
  return useMutation({
    mutationFn: (payload: PrescriptionItemPayload) =>
      addPrescriptionItem(id, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: prescriptionQueryKeys.itemPages(viewerId, id),
      });
    },
    onError: (error) => {
      if (!isPrescriptionGone(error)) return;
      // Reset instead of invalidate: the old prescription must not stay visible.
      void queryClient.resetQueries({
        queryKey: prescriptionQueryKeys.detail(viewerId, medical_record_id),
      });
      queryClient.removeQueries({
        queryKey: prescriptionQueryKeys.itemPages(viewerId, id),
        type: "inactive",
      });
    },
  });
}
