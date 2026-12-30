import axiosClient from "@/api/axios-client";
import type {
  AssignClinicAdminPayload,
  AssignClinicAdminResponse,
  Clinic,
  ClinicAdminListData,
  ClinicAdminListItem,
  ClinicAdminListParams,
  ClinicAdminListResponse,
  ClinicDetailResponse,
  ClinicListData,
  ClinicListParams,
  ClinicListResponse,
  ClinicReadOptions,
  ClinicService,
  ClinicServiceDetailResponse,
  ClinicServiceListData,
  ClinicServiceListParams,
  ClinicServiceListResponse,
  CreateClinicPayload,
  CreateClinicResponse,
  DeleteClinicResponse,
  RemoveClinicAdminResponse,
  UpdateClinicPayload,
  UpdateClinicResponse,
  UpdateClinicStatusPayload,
  UpdateClinicStatusResponse,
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

// GET /api/clinics/assigned
export async function getAssignedClinics(
  params: ClinicListParams,
  signal?: AbortSignal,
): Promise<ClinicListData> {
  const { data } = await axiosClient.get<ClinicListResponse>(
    "/api/clinics/assigned",
    { params, signal },
  );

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

// POST /api/clinics
export async function createClinic(
  payload: CreateClinicPayload,
): Promise<Clinic> {
  const { data } = await axiosClient.post<CreateClinicResponse>(
    "/api/clinics",
    payload,
  );

  return data.data;
}

// PATCH /api/clinics/:id
export async function updateClinic(
  id: string,
  payload: UpdateClinicPayload,
): Promise<Clinic> {
  const { data } = await axiosClient.patch<UpdateClinicResponse>(
    `/api/clinics/${encodeURIComponent(id)}`,
    payload,
  );

  return data.data;
}

// PATCH /api/clinics/:id/status
export async function updateClinicStatus(
  id: string,
  payload: UpdateClinicStatusPayload,
): Promise<Clinic> {
  const { data } = await axiosClient.patch<UpdateClinicStatusResponse>(
    `/api/clinics/${encodeURIComponent(id)}/status`,
    payload,
  );

  return data.data;
}

// DELETE /api/clinics/:id
export async function deleteClinic(id: string): Promise<null> {
  const { data } = await axiosClient.delete<DeleteClinicResponse>(
    `/api/clinics/${encodeURIComponent(id)}`,
  );

  return data.data;
}

// GET /api/clinics/:clinicId/admins
export async function getClinicAdmins(
  clinicId: string,
  params: ClinicAdminListParams,
  options?: Pick<ClinicReadOptions, "signal">,
): Promise<ClinicAdminListData> {
  const { data } = await axiosClient.get<ClinicAdminListResponse>(
    `/api/clinics/${encodeURIComponent(clinicId)}/admins`,
    {
      signal: options?.signal,
      params,
    },
  );

  return data.data;
}

// POST /api/clinics/:clinicId/admins
export async function assignClinicAdmin(
  clinicId: string,
  payload: AssignClinicAdminPayload,
): Promise<ClinicAdminListItem> {
  const { data } = await axiosClient.post<AssignClinicAdminResponse>(
    `/api/clinics/${encodeURIComponent(clinicId)}/admins`,
    payload,
  );

  return data.data;
}

// DELETE /api/clinics/:clinicId/admins/:userId
export async function removeClinicAdmin(
  clinicId: string,
  userId: string,
): Promise<null> {
  const { data } = await axiosClient.delete<RemoveClinicAdminResponse>(
    `/api/clinics/${encodeURIComponent(clinicId)}/admins/${encodeURIComponent(userId)}`,
  );

  return data.data;
}

// GET /api/clinics/:clinicId/services
export async function getPublicClinicServices(
  clinicId: string,
  params: ClinicServiceListParams,
  options?: Pick<ClinicReadOptions, "signal">,
): Promise<ClinicServiceListData> {
  const { data } = await axiosClient.get<ClinicServiceListResponse>(
    `/api/clinics/${encodeURIComponent(clinicId)}/services`,
    {
      signal: options?.signal,
      skipAuth: true,
      params,
    },
  );

  return data.data;
}

// GET /api/clinics/:clinicId/services/:serviceId
export async function getPublicClinicService(
  clinicId: string,
  serviceId: string,
  options?: Pick<ClinicReadOptions, "signal">,
): Promise<ClinicService> {
  const { data } = await axiosClient.get<ClinicServiceDetailResponse>(
    `/api/clinics/${encodeURIComponent(clinicId)}/services/${encodeURIComponent(serviceId)}`,
    { signal: options?.signal, skipAuth: true },
  );

  return data.data;
}
