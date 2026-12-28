import type { z } from "zod";
import type { petDetailsSchema } from "../schemas/pet.schema";
import type { petVaccinationHistorySchema } from "../schemas/pet-vaccination-history.schema";
import type { adminPetListSchema, petListSchema } from "../schemas/pet-list.schema";

export interface PetListParams {
  page: number;
  limit: number;
  search?: string;
}

export type AdminPetListResponse = z.infer<typeof adminPetListSchema>;
export type AdminPet = AdminPetListResponse["data"]["items"][number];

export interface AdminPetListParams extends PetListParams {
  species?: string;
  gender?: "Male" | "Female" | "Unknown";
  owner_user_id?: string;
  sort_by: "created_at" | "name" | "date_of_birth";
  sort_order: "ASC" | "DESC";
}

export type PetListResponse = z.infer<typeof petListSchema>;
export type PetListItem = PetListResponse["data"]["items"][number];
export type PetListMeta = PetListResponse["data"]["meta"];
export type VaccinationHistory = z.infer<typeof petVaccinationHistorySchema>["data"];

export type PetDetailsResponse = z.infer<typeof petDetailsSchema>;
export type PetDetails = PetDetailsResponse["data"];
