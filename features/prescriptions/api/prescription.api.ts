import axiosClient from "@/api/axios-client";
import type {
  Prescription,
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
