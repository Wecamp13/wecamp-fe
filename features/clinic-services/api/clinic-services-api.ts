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

export interface ClinicServicesPage {
  items: ClinicService[];
  meta: {
    page: number;
    limit: number;
    total: number;
    total_pages: number;
  };
}

interface ApiResponse<T> {
  code: number;
  message: string;
  data: T;
}

export async function fetchClinicServices(
  clinicId: string,
  page: number,
  limit: number,
): Promise<ClinicServicesPage> {
  const { data } = await axiosClient.get<ApiResponse<ClinicServicesPage>>(
    `/api/clinics/${encodeURIComponent(clinicId)}/services`,
    { params: { page, limit } },
  );

  return data.data;
}
