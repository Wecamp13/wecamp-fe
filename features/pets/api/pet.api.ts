import type { UpdatePetPayload } from "../schemas/update-pet.schema";
import axiosClient from "@/api/axios-client";
import type { CreatePetPayload } from "../schemas/create-pet.schema";
import { adminPetListSchema, createdPetSchema, petListSchema } from "../schemas/pet-list.schema";
import { adminPetDetailsSchema, deletePetSchema, petDetailsSchema, petIdSchema, type AdminPetProfile } from "../schemas/pet.schema";
import { petVaccinationHistorySchema } from "../schemas/pet-vaccination-history.schema";
import type { AdminPetListParams, AdminPetListResponse, PetDetails, PetListParams, PetListResponse, VaccinationHistory } from "../types/pet.types";

async function fetchPetList(params: PetListParams, signal: AbortSignal): Promise<unknown> {
  const { data } = await axiosClient.get<unknown>("/api/pets", { params, signal });
  return data;
}

export async function getAdminPets(
  params: AdminPetListParams,
  signal: AbortSignal,
): Promise<AdminPetListResponse["data"]> {
  return adminPetListSchema.parse(await fetchPetList(params, signal)).data;
}

export async function getMyPets(
  params: PetListParams,
  signal: AbortSignal,
): Promise<PetListResponse["data"]> {
  return petListSchema.parse(await fetchPetList(params, signal)).data;
}

export async function getPetVaccinationHistory(
  id: string,
  page: number,
  limit: number,
  signal: AbortSignal,
): Promise<VaccinationHistory> {
  const petId = petIdSchema.parse(id).toLowerCase();
  const { data } = await axiosClient.get<unknown>(`/api/pets/${petId}/vaccinations`, {
    params: { scope: "mine", page, limit },
    signal,
  });
  return petVaccinationHistorySchema.refine(
    (response) => response.data.pet.id.toLowerCase() === petId,
    { path: ["data", "pet", "id"] },
  ).parse(data).data;
}

export function getPetById(id: string, signal: AbortSignal): Promise<PetDetails> {
  return fetchPetById(id, signal, petDetailsSchema);
}

export function getAdminPetById(id: string, signal: AbortSignal): Promise<AdminPetProfile> {
  return fetchPetById(id, signal, adminPetDetailsSchema);
}

async function fetchPetById<T extends { id: string }>(
  id: string, signal: AbortSignal, schema: { parse: (data: unknown) => { data: T } },
): Promise<T> {
  const petId = petIdSchema.parse(id).toLowerCase();
  const { data } = await axiosClient.get<unknown>(`/api/pets/${petId}`, { signal });
  const response = schema.parse(data);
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
