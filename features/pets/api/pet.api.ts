import axiosClient from "@/api/axios-client";
import type { CreatePetPayload } from "../schemas/create-pet.schema";
import { createdPetSchema, petListSchema } from "../schemas/pet-list.schema";
import type { PetListParams, PetListResponse } from "../types/pet.types";

export async function getMyPets(
  params: PetListParams,
  signal: AbortSignal,
): Promise<PetListResponse["data"]> {
  const { data } = await axiosClient.get<unknown>("/api/pets", { params, signal });
  return petListSchema.parse(data).data;
}

export async function createPet(payload: CreatePetPayload) {
  const { data } = await axiosClient.post<unknown>("/api/pets", payload);
  return createdPetSchema.parse(data).data;
}
