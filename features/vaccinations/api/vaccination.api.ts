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
