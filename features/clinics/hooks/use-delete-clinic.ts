"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { deleteClinic } from "../api/clinic.api";
import { clinicQueryKeys } from "./clinic-query-keys";

export function useDeleteClinic() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => deleteClinic(id),
    onSuccess: async (_data, id) => {
      const adminDetail = {
        queryKey: clinicQueryKeys.detail(id, false),
      };

      // The edit page is still mounted during navigation. Refetching that
      // detail would 404 and the Axios interceptor would toast the error.
      await queryClient.cancelQueries(adminDetail);
      queryClient.removeQueries({ ...adminDetail, type: "inactive" });
      queryClient.removeQueries({
        queryKey: clinicQueryKeys.detail(id, true),
        type: "inactive",
      });
      void queryClient.invalidateQueries({
        predicate: (query) => {
          const key = query.queryKey;
          if (!Array.isArray(key) || key[0] !== "clinics") {
            return false;
          }

          return !(key[1] === "detail" && key[2] === id && key[3] === false);
        },
      });
    },
  });
}
