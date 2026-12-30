import axiosClient from "@/api/axios-client";

export interface ClinicService {
  id: string;
  clinic_id: string;
  name: string;
  description: string | null;
  symptoms: string | null;
  price: number;
  duration_minutes: number;
  is_active: boolean;
}

export interface ClinicServiceDetails extends ClinicService {
  created_at: string;
  updated_at: string;
}

export interface CreateClinicServiceRequest {
  name: string;
  description?: string | null;
  symptoms?: string | null;
  price: number;
  duration_minutes: number;
  is_active: boolean;
}

export interface UpdateClinicServiceRequest {
  name?: string;
  description?: string | null;
  symptoms?: string | null;
  price?: number;
  duration_minutes?: number;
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

export interface ApiResponse<T> {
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

export async function createClinicService(
  clinicId: string,
  request: CreateClinicServiceRequest,
): Promise<ClinicServiceDetails> {
  const { data } = await axiosClient.post<ApiResponse<ClinicServiceDetails>>(
    `/api/clinics/${encodeURIComponent(clinicId)}/services`,
    request,
  );

  return data.data;
}

export async function updateClinicService(
  clinicId: string,
  serviceId: string,
  request: UpdateClinicServiceRequest,
): Promise<ClinicServiceDetails> {
  const { data } = await axiosClient.patch<ApiResponse<ClinicServiceDetails>>(
    `/api/clinics/${encodeURIComponent(clinicId)}/services/${encodeURIComponent(serviceId)}`,
    request,
  );

  return data.data;
}

export async function deleteClinicService(
  clinicId: string,
  serviceId: string,
): Promise<void> {
  await axiosClient.delete(
    `/api/clinics/${encodeURIComponent(clinicId)}/services/${encodeURIComponent(serviceId)}`,
  );
}

export async function fetchClinicServiceDetails(
  clinicId: string,
  serviceId: string,
): Promise<ClinicServiceDetails> {
  const { data } = await axiosClient.get<ApiResponse<ClinicServiceDetails>>(
    `/api/clinics/${encodeURIComponent(clinicId)}/services/${encodeURIComponent(serviceId)}`,
  );

  return data.data;
}


export interface UpdateClinicServiceStatusInput {
  clinicId: string;
  serviceId: string;
  isActive: boolean;
}

/** Updates a service's availability; the backend enforces clinic ownership. */
export async function updateClinicServiceStatus({
  clinicId,
  serviceId,
  isActive,
}: UpdateClinicServiceStatusInput): Promise<ClinicServiceDetails> {
  const { data } = await axiosClient.patch<ApiResponse<ClinicServiceDetails>>(
    `/api/clinics/${encodeURIComponent(clinicId)}/services/${encodeURIComponent(serviceId)}/status`,
    { is_active: isActive },
  );
  return data.data;
}
