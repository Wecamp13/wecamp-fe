import type { QueryClient } from "@tanstack/react-query";

import { ApiError } from "@/lib/errors";
import type { Prescription } from "../types/prescription.types";
import { prescriptionQueryKeys } from "./prescription-query-keys";

export function isPrescriptionGone(error: unknown): boolean {
  return error instanceof ApiError && error.statusCode === 404;
}

export function refreshGonePrescription(
  queryClient: QueryClient,
  viewerId: string,
  { id, medical_record_id }: Prescription,
): void {
  // Reset instead of invalidate: the old prescription must not stay visible.
  void queryClient.resetQueries({
    queryKey: prescriptionQueryKeys.detail(viewerId, medical_record_id),
  });
  queryClient.removeQueries({
    queryKey: prescriptionQueryKeys.itemPages(viewerId, id),
    type: "inactive",
  });
}
