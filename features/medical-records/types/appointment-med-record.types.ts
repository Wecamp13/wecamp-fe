import { DataResponse } from "@/types/response/data-response.type";
import { MedicalRecordDetailData } from "./medical-record.types";

// GET /api/appointments/{appointmentId}/medical-record

// res
export type AppointmentMedicalRecordResponse =
  DataResponse<MedicalRecordDetailData>;
