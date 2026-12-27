import { DataResponse } from "@/types/response/data-response.type";
import { MedicalRecordDetailData } from "./medical-record.types";

// GET /api/appointments/{appointmentId}/medical-record
// res
export type AppointmentMedicalRecordResponse =
  DataResponse<MedicalRecordDetailData>;

// POST /api/appointments/{appointmentId}/medical-record
export interface CreateDiagnosisRequest {
  name: string;
  description?: string | null;
  severity?: "MILD" | "MODERATE" | "SEVERE" | null;
}

export interface CreateAppointmentMedicalRecordRequest {
  examination_notes?: string | null;
  treatment_notes?: string | null;
  diagnoses: CreateDiagnosisRequest[];
}

// POST res
export type CreateAppointmentMedicalRecordResponse =
  DataResponse<MedicalRecordDetailData>;
