import { z } from "zod";
import { vaccinationWriteSchema } from "../schemas/create-vaccination.schema";
import type { VaccinationPatch } from "../schemas/update-vaccination.schema";
import axiosClient from "@/api/axios-client";
import { vaccinationListSchema } from "../schemas/vaccination-list.schema";
import { vaccinationDetailsSchema, vaccinationIdSchema } from "../schemas/vaccination-details.schema";
import type { ListParams, VaccinationDetails, VaccinationList, VaccinationScope } from "../types/vaccination.types";

export async function getVaccinations(
  params: ListParams,
  signal: AbortSignal,
): Promise<VaccinationList> {
  const { data } = await axiosClient.get<unknown>("/api/vaccinations", { params, signal });
  return vaccinationListSchema.parse(data).data;
}

export async function getVaccinationById(
  id: string,
  scope: VaccinationScope,
  signal: AbortSignal,
): Promise<VaccinationDetails> {
  const recordId = vaccinationIdSchema.parse(id);
  const { data } = await axiosClient.get<unknown>(`/api/vaccinations/${recordId}`, {
    params: { scope },
    signal,
  });
  const record = vaccinationDetailsSchema.parse(data).data;
  if (record.id !== recordId) throw new Error("Unexpected vaccination ID in response");
  return record;
}

export async function deleteVaccination(id: string, scope: VaccinationScope): Promise<void> {
  const recordId = vaccinationIdSchema.parse(id);
  const response = await axiosClient.delete(`/api/vaccinations/${recordId}`, { params: { scope } });
  if (response.status !== 204) throw new Error("Unexpected vaccination deletion response");
}

const updatedVaccinationSchema = vaccinationWriteSchema.extend({ code: z.literal(200) });

export async function updateVaccination(
  record: VaccinationDetails, scope: VaccinationScope, changes: VaccinationPatch,
): Promise<void> {
  const id = vaccinationIdSchema.parse(record.id);
  if (!record.can_edit || !Object.keys(changes).length) throw new Error("Invalid vaccination update");
  const response = await axiosClient.patch<unknown>(`/api/vaccinations/${id}`, changes, {
    params: { scope }, skipErrorToast: true,
  });
  const { data } = updatedVaccinationSchema.parse(response.data);
  if (response.status !== 200 || data.id !== id || data.pet_id !== record.pet.id ||
      data.source !== record.source || data.medical_record_id !== record.medical_record_id ||
      data.recorded_by_clinic_id !== (record.recorded_by_clinic?.id ?? null)) {
    throw new Error("Unexpected vaccination update response");
  }
}
