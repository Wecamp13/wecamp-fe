"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { removePrescriptionItem } from "../api/prescription.api";
import type {
  Prescription,
  PrescriptionItemListResponse,
} from "../types/prescription.types";
import { isPrescriptionGone, refreshGoneMedicine } from "./prescription-gone";
import { prescriptionQueryKeys } from "./prescription-query-keys";

export function useRemovePrescriptionItem(
  viewerId: string,
  prescription: Prescription,
) {
  const queryClient = useQueryClient();
  const queryKey = prescriptionQueryKeys.itemPages(viewerId, prescription.id);

  return useMutation({
    mutationFn: removePrescriptionItem,
    onSuccess: async (_result, id) => {
      // An older answer must not bring the removed medicine back.
      await queryClient.cancelQueries({ queryKey });
      queryClient.setQueriesData<PrescriptionItemListResponse["data"]>(
        { queryKey },
        (list) =>
          list && {
            ...list,
            items: list.items.filter((item) => item.id !== id),
            meta: { ...list.meta, total: Math.max(0, list.meta.total - 1) },
          },
      );
      // Medicines of the next page move up.
      void queryClient.invalidateQueries({ queryKey });
    },
    onError: (error) => {
      if (!isPrescriptionGone(error)) return;
      refreshGoneMedicine(queryClient, viewerId, prescription);
    },
  });
}
