import type { MedicalRecordQuery } from "@/features/medical-records/types/medical-record.types";
import type { PrescriptionItemQuery } from "../types/prescription.types";

// The viewer's id is part of every key, so one account never reads another
// account's cached prescriptions.
export const prescriptionQueryKeys = {
  all: ["prescriptions"] as const,
  records: (viewerId: string, params: MedicalRecordQuery) =>
    ["prescriptions", viewerId, "records", params] as const,
  record: (viewerId: string, medicalRecordId: string) =>
    ["prescriptions", viewerId, "record", medicalRecordId] as const,
  detail: (viewerId: string, medicalRecordId: string) =>
    ["prescriptions", viewerId, "detail", medicalRecordId] as const,
  // Every page of medicines of one prescription.
  itemPages: (viewerId: string, prescriptionId: string) =>
    ["prescriptions", viewerId, "items", prescriptionId] as const,
  items: (
    viewerId: string,
    prescriptionId: string,
    params: PrescriptionItemQuery,
  ) => ["prescriptions", viewerId, "items", prescriptionId, params] as const,
};
