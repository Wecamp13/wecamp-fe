import type { UpdatePetPayload } from "../schemas/update-pet.schema";
import axiosClient from "@/api/axios-client";
import type { CreatePetPayload } from "../schemas/create-pet.schema";
import { createdPetSchema, petListSchema } from "../schemas/pet-list.schema";
import { deletePetSchema, petDetailsSchema, petIdSchema } from "../schemas/pet.schema";
import type { PetDetails, PetListParams, PetListResponse } from "../types/pet.types";

export async function getMyPets(
  params: PetListParams,
  signal: AbortSignal,
): Promise<PetListResponse["data"]> {
  const { data } = await axiosClient.get<unknown>("/api/pets", { params, signal });
  return petListSchema.parse(data).data;
}

export async function getPetById(id: string, signal: AbortSignal): Promise<PetDetails> {
  const petId = petIdSchema.parse(id).toLowerCase();
  const { data } = await axiosClient.get<unknown>(`/api/pets/${petId}`, { signal });
  const response = petDetailsSchema.parse(data);
  if (response.data.id.toLowerCase() !== petId) {
    throw new Error("Unexpected pet ID in response");
  }
  return response.data;
}

export async function createPet(payload: CreatePetPayload) {
  const { data } = await axiosClient.post<unknown>("/api/pets", payload);
  return createdPetSchema.parse(data).data;
}

export async function updatePet(id: string, changes: UpdatePetPayload): Promise<PetDetails> {
  const petId = petIdSchema.parse(id).toLowerCase();
  if (!Object.keys(changes).length) throw new Error("Empty pet update");
  const { data } = await axiosClient.patch<unknown>(`/api/pets/${petId}`, changes);
  const updated = petDetailsSchema.parse(data).data;
  if (updated.id.toLowerCase() !== petId) throw new Error("Unexpected pet ID in response");
  return updated;
}

export async function deletePet(id: string): Promise<void> {
  const petId = petIdSchema.parse(id).toLowerCase();
  const { data } = await axiosClient.delete<unknown>(`/api/pets/${petId}`);
  deletePetSchema.parse(data);
}
