import type { DataResponse } from "@/types/response/data-response.type";
import type { TableResponse } from "@/types/response/table-response.type";

// GET /api/medical-records/{medicalRecordId}/prescription
export interface Prescription {
  id: string;
  medical_record_id: string;
  instructions: string | null;
  // A calendar day, YYYY-MM-DD.
  issued_at: string;
}

// `data` is null when the medical record has no prescription yet.
export type PrescriptionResponse = DataResponse<Prescription | null>;

// GET /api/prescriptions/{prescriptionId}/items
export interface PrescriptionItem {
  id: string;
  prescription_id: string;
  medication_name: string;
  dosage: string;
  frequency: string;
  duration_days: number;
  instructions: string | null;
}

export interface PrescriptionItemQuery {
  page: number;
  limit: number;
  sort_by: "medication_name" | "dosage" | "frequency" | "duration_days";
  sort_order: "ASC" | "DESC";
}

export type PrescriptionItemListResponse = TableResponse<PrescriptionItem>;
