import axiosClient from "@/api/axios-client";
import type {
  Clinic,
  ClinicDetailResponse,
  ClinicListData,
  ClinicListParams,
  ClinicListResponse,
  ClinicReadOptions,
} from "../types/clinic.types";

function toReadConfig(options?: ClinicReadOptions) {
  return {
    signal: options?.signal,
    skipAuth: options?.skipAuth,
  };
}

// GET /api/clinics
export async function getClinics(
  params: ClinicListParams,
  options?: ClinicReadOptions,
): Promise<ClinicListData> {
  const { data } = await axiosClient.get<ClinicListResponse>("/api/clinics", {
    ...toReadConfig(options),
    params,
  });

  return data.data;
}

// GET /api/clinics/:id
export async function getClinicById(
  id: string,
  options?: ClinicReadOptions,
): Promise<Clinic> {
  const { data } = await axiosClient.get<ClinicDetailResponse>(
    `/api/clinics/${encodeURIComponent(id)}`,
    toReadConfig(options),
  );

  return data.data;
}
