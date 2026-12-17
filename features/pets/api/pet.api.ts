import axiosClient from "@/api/axios-client";
import { petListSchema } from "../schemas/pet-list.schema";
import type { PetListParams, PetListResponse } from "../types/pet.types";

export async function getMyPets(
  params: PetListParams,
  signal: AbortSignal,
): Promise<PetListResponse["data"]> {
  const { data } = await axiosClient.get<unknown>("/api/pets", { params, signal });
  return petListSchema.parse(data).data;
}
