import { DataResponse } from "@/types/response/data-response.type";

// GET /api/medical-records/{medicalRecordId}/diagnoses
export type DiagnosisSeverity = "MILD" | "MODERATE" | "SEVERE";

export interface DiagnosisResponse {
  id: string;
  medical_record_id: string;
  name: string;
  description: string | null;
  severity: DiagnosisSeverity | null;
}

export type DiagnosisListResponse = DataResponse<DiagnosisResponse[]>;

// POST /api/medical-records/{medicalRecordId}/diagnoses
export type CreateDiagnosisResponse = DataResponse<DiagnosisResponse>;
