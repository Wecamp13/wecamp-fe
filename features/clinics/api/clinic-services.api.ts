import axiosClient from "@/api/axios-client";
import type { ApiResponse, ClinicService } from "../types/clinic-service.types";

export interface UpdateClinicServiceStatusInput {
  clinicId: string;
  serviceId: string;
  isActive: boolean;
}

/** Updates one clinic service's availability. The API enforces clinic ownership. */
export async function updateClinicServiceStatus({
  clinicId,
  serviceId,
  isActive,
}: UpdateClinicServiceStatusInput): Promise<ClinicService> {
  const { data } = await axiosClient.patch<ApiResponse<ClinicService>>(
    `/api/clinics/${encodeURIComponent(clinicId)}/services/${encodeURIComponent(serviceId)}/status`,
    { is_active: isActive },
  );
  return data.data;
}
