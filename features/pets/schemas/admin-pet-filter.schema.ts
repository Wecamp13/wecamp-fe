import { z } from "zod";
import { genders, species } from "./create-pet.schema";

export const adminPetFilterSchema = z.object({
  search: z.string().trim(),
  species: z.union([z.literal(""), z.enum(species)]),
  other: z.string().trim(),
  gender: z.union([z.literal(""), z.enum(genders)]),
  sort_by: z.enum(["created_at", "name", "date_of_birth"]),
  sort_order: z.enum(["DESC", "ASC"]),
});

export type PetFilters = z.infer<typeof adminPetFilterSchema>;

export const defaultFilters: PetFilters = {
  search: "",
  species: "",
  other: "",
  gender: "",
  sort_by: "created_at",
  sort_order: "DESC",
};
