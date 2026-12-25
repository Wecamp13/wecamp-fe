"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { assignClinicAdmin } from "../api/clinic.api";
import type { AssignClinicAdminPayload } from "../types/clinic.types";
import { clinicQueryKeys } from "./clinic-query-keys";

export function useAssignClinicAdmin() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      clinicId,
      payload,
    }: {
      clinicId: string;
      payload: AssignClinicAdminPayload;
    }) => assignClinicAdmin(clinicId, payload),
    onSuccess: (_data, { clinicId }) => {
      void queryClient.invalidateQueries({
        queryKey: clinicQueryKeys.adminLists(clinicId),
      });
      // The backend can add the CLINIC_ADMIN role to the assigned user.
      void queryClient.invalidateQueries({ queryKey: ["users"] });
    },
  });
}
