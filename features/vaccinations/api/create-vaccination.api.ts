import axiosClient from "@/api/axios-client";
import { vaccinationWriteSchema, type CreatedVaccination, type CreateVaccinationPayload } from "../schemas/create-vaccination.schema";
import type { ListParams } from "../types/vaccination.types";

export async function createVaccination(
  petId: string, scope: ListParams["scope"], payload: CreateVaccinationPayload,
): Promise<CreatedVaccination> {
  const recordId = "medical_record_id" in payload ? payload.medical_record_id : undefined;
  if (scope === "clinic" && !recordId) {
    throw new Error("Clinic vaccinations require a medical record");
  }
  const { data, status } = await axiosClient.post<unknown>(
    `/api/pets/${petId}/vaccinations`, payload, { params: { scope } },
  );
  const record = vaccinationWriteSchema.parse(data).data;
  if (record.pet_id !== petId) throw new Error("Unexpected pet ID in vaccination response");
  if (scope === "clinic" && (status !== 201 || record.source !== "CLINIC_RECORDED" ||
      !record.recorded_by_clinic_id || record.medical_record_id !== recordId)) {
    throw new Error("Unexpected clinic vaccination response");
  }
  if (scope === "mine" && (status !== 201 || record.source !== "SELF_REPORTED" ||
      record.medical_record_id !== null || record.recorded_by_clinic_id !== null)) {
    throw new Error("Unexpected self-reported vaccination response");
  }
  return record;
}
