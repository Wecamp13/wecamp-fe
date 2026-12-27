import { QueryRequest } from "@/types/request/query-request.type";
import { DataResponse } from "@/types/response/data-response.type";
import { TableResponse } from "@/types/response/table-response.type";

export type MedicalRecordArea = "admin" | "clinic-admin";

export type MedicalRecordSortBy =
  | "appointment_date"
  | "examined_at"
  | "created_at"
  | "updated_at";

export type MedicalRecordSortOrder = "ASC" | "DESC";

// shared
export interface DiagnosisResponse {
  id: string;
  medical_record_id: string;
  name: string;
  description: string | null;
  severity: string | null;
}

export interface MedicalRecordAppointmentResponse {
  id: string;
  appointment_date: string;
  status: string;
}

// GET /api/medical-records
// req
export interface MedicalRecordQuery extends QueryRequest {
  clinic_id?: string;
}

// res
export interface MedicalRecordResponse {
  id: string;
  appointment_id: string;
  pet_id: string;
  clinic_id: string;
  appointment_date: string;
  examined_by: string;
  examination_notes: string | null;
  treatment_notes: string | null;
  examined_at: string;
  created_at: string;
  updated_at: string;
  appointment: MedicalRecordAppointmentResponse;
}

export type MedicalRecordListResponse = TableResponse<MedicalRecordResponse>;

// GET /api/medical-records/{id}
export interface MedicalRecordDetailData extends MedicalRecordResponse {
  pet: {
    id: string;
    name: string;
    species: string;
  };
  clinic: {
    id: string;
    name: string;
  };
  examiner: {
    id: string;
    full_name: string;
  };
  diagnoses: DiagnosisResponse[];
}

export type MedicalRecordDetailResponse = DataResponse<MedicalRecordDetailData>;

// PATCH /api/medical-records/{id}
// res
export type MedicalRecordUpdateResponse = DataResponse<MedicalRecordDetailData>;
