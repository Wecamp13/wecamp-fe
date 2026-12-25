"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { ApiError } from "@/lib/errors";

import { removeClinicAdmin } from "../api/clinic.api";
import { clinicQueryKeys } from "./clinic-query-keys";

export function useRemoveClinicAdmin() {
  const queryClient = useQueryClient();

  const refreshAdmins = (clinicId: string) =>
    queryClient.invalidateQueries({
      queryKey: clinicQueryKeys.adminLists(clinicId),
    });

  return useMutation({
    mutationFn: ({ clinicId, userId }: { clinicId: string; userId: string }) =>
      removeClinicAdmin(clinicId, userId),
    onSuccess: (_data, { clinicId }) => {
      void refreshAdmins(clinicId);
    },
    onError: (error, { clinicId }) => {
      // The assignment is already gone, so the listed row is out of date.
      if (error instanceof ApiError && error.statusCode === 404) {
        void refreshAdmins(clinicId);
      }
    },
  });
}
