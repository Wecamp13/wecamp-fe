import axiosClient from "@/api/axios-client";
import { vaccinationListSchema } from "../schemas/vaccination-list.schema";
import type { ListParams, VaccinationList } from "../types/vaccination.types";

export async function getVaccinations(
  params: ListParams,
  signal: AbortSignal,
): Promise<VaccinationList> {
  const { data } = await axiosClient.get<unknown>("/api/vaccinations", { params, signal });
  return vaccinationListSchema.parse(data).data;
}
