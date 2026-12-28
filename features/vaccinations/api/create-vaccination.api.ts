import axiosClient from "@/api/axios-client";
import { vaccinationWriteSchema, type CreatedVaccination, type CreateVaccinationPayload } from "../schemas/create-vaccination.schema";
import type { ListParams } from "../types/vaccination.types";

export async function createVaccination(
  petId: string, scope: ListParams["scope"], payload: CreateVaccinationPayload,
): Promise<CreatedVaccination> {
  const { data } = await axiosClient.post<unknown>(
    `/api/pets/${petId}/vaccinations`, payload, { params: { scope } },
  );
  const record = vaccinationWriteSchema.parse(data).data;
  if (record.pet_id !== petId) throw new Error("Unexpected pet ID in vaccination response");
  return record;
}
