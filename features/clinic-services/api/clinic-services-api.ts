import axiosClient from "@/api/axios-client";

export interface ClinicService {
  id: string;
  clinic_id: string;
  name: string;
  description: string | null;
  price: number;
  duration_minutes: number;
  is_active: boolean;
}

interface ApiResponse<T> {
  code: number;
  message: string;
  data: T;
}

export async function fetchClinicServices(
  clinicId: string,
): Promise<ClinicService[]> {
  const { data } = await axiosClient.get<ApiResponse<ClinicService[]>>(
    `/api/clinics/${encodeURIComponent(clinicId)}/services`,
  );

  return data.data;
}
