import axiosClient from "@/api/axios-client";
import type { DataResponse } from "@/types/response/data-response.type";
import type {
  CreatePrescriptionPayload,
  PrescriptionItemPayload,
  UpdatePrescriptionItemPayload,
  UpdatePrescriptionPayload,
} from "../schemas/prescription.schema";
import type {
  Prescription,
  PrescriptionItem,
  PrescriptionItemListResponse,
  PrescriptionItemQuery,
  PrescriptionResponse,
} from "../types/prescription.types";

// GET /api/medical-records/{medicalRecordId}/prescription
export async function getPrescription(
  medicalRecordId: string,
  signal?: AbortSignal,
): Promise<Prescription | null> {
  const { data } = await axiosClient.get<PrescriptionResponse>(
    `/api/medical-records/${medicalRecordId}/prescription`,
    { signal, skipErrorToast: true },
  );

  return data.data;
}

// POST /api/medical-records/{medicalRecordId}/prescription
export async function createPrescription(
  medicalRecordId: string,
  payload: CreatePrescriptionPayload,
): Promise<Prescription> {
  const { data } = await axiosClient.post<DataResponse<Prescription>>(
    `/api/medical-records/${medicalRecordId}/prescription`,
    payload,
    { skipErrorToast: true },
  );

  return data.data;
}

// PATCH /api/prescriptions/{prescriptionId}
export async function updatePrescription(
  prescriptionId: string,
  payload: UpdatePrescriptionPayload,
): Promise<Prescription> {
  const { data } = await axiosClient.patch<DataResponse<Prescription>>(
    `/api/prescriptions/${prescriptionId}`,
    payload,
    { skipErrorToast: true },
  );

  return data.data;
}

// DELETE /api/prescriptions/{prescriptionId}
export async function deletePrescription(
  prescriptionId: string,
): Promise<void> {
  await axiosClient.delete(`/api/prescriptions/${prescriptionId}`, {
    skipErrorToast: true,
  });
}

// GET /api/prescriptions/{prescriptionId}/items
export async function getPrescriptionItems(
  prescriptionId: string,
  params: PrescriptionItemQuery,
  signal?: AbortSignal,
): Promise<PrescriptionItemListResponse["data"]> {
  const { data } = await axiosClient.get<PrescriptionItemListResponse>(
    `/api/prescriptions/${prescriptionId}/items`,
    { signal, skipErrorToast: true, params },
  );

  return data.data;
}

// POST /api/prescriptions/{prescriptionId}/items
export async function addPrescriptionItem(
  prescriptionId: string,
  payload: PrescriptionItemPayload,
): Promise<PrescriptionItem> {
  const { data } = await axiosClient.post<DataResponse<PrescriptionItem>>(
    `/api/prescriptions/${prescriptionId}/items`,
    payload,
    { skipErrorToast: true },
  );

  return data.data;
}

// PATCH /api/prescription-items/{id}
export async function updatePrescriptionItem(
  id: string,
  payload: UpdatePrescriptionItemPayload,
): Promise<PrescriptionItem> {
  const { data } = await axiosClient.patch<DataResponse<PrescriptionItem>>(
    `/api/prescription-items/${id}`,
    payload,
    { skipErrorToast: true },
  );

  return data.data;
}

// DELETE /api/prescription-items/{id}
export async function removePrescriptionItem(id: string): Promise<void> {
  await axiosClient.delete(`/api/prescription-items/${id}`, {
    skipErrorToast: true,
  });
}
