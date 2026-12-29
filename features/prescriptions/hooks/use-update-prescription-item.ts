"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { updatePrescriptionItem } from "../api/prescription.api";
import type { UpdatePrescriptionItemPayload } from "../schemas/prescription.schema";
import type {
  Prescription,
  PrescriptionItemListResponse,
} from "../types/prescription.types";
import { isPrescriptionGone, refreshGoneMedicine } from "./prescription-gone";
import { prescriptionQueryKeys } from "./prescription-query-keys";

export function useUpdatePrescriptionItem(
  viewerId: string,
  prescription: Prescription,
) {
  const queryClient = useQueryClient();
  const queryKey = prescriptionQueryKeys.itemPages(viewerId, prescription.id);

  return useMutation({
    mutationFn: ({
      id,
      changes,
    }: {
      id: string;
      changes: UpdatePrescriptionItemPayload;
    }) => updatePrescriptionItem(id, changes),
    onSuccess: async (updated) => {
      // An older answer must not replace the updated medicine.
      await queryClient.cancelQueries({ queryKey });
      queryClient.setQueriesData<PrescriptionItemListResponse["data"]>(
        { queryKey },
        (list) =>
          list && {
            ...list,
            items: list.items.map((item) =>
              item.id === updated.id ? updated : item,
            ),
          },
      );
      // A new name can move the medicine to another place in the sorted list.
      void queryClient.invalidateQueries({ queryKey });
    },
    onError: (error) => {
      if (!isPrescriptionGone(error)) return;
      refreshGoneMedicine(queryClient, viewerId, prescription);
    },
  });
}
