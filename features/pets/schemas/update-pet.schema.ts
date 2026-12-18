import { petFormSchema, type PetFormValues } from "./create-pet.schema";

export type UpdatePetPayload = Partial<{
  name: string;
  species: PetFormValues["species"];
  species_other: string;
  breed: string | null;
  gender: Exclude<PetFormValues["gender"], ""> | null;
  date_of_birth: string | null;
  weight: number | null;
  color: string | null;
  notes: string | null;
  avatar_file_id: string | null;
}>;

function weight(value: string) {
  return value.trim() ? Number(value.trim().replace(",", ".")) : null;
}

// PATCH omits untouched fields and uses null to clear a saved value.
export function changedFields(initial: PetFormValues, values: PetFormValues): UpdatePetPayload {
  const changes: UpdatePetPayload = {};
  if (values.name.trim() !== initial.name.trim()) changes.name = values.name.trim();
  const other = values.species_other.trim();
  if (values.species !== initial.species ||
      (values.species === "Other" && other !== initial.species_other.trim())) {
    changes.species = values.species;
    if (values.species === "Other") changes.species_other = other;
  }
  for (const key of ["breed", "color", "notes", "date_of_birth"] as const) {
    if (values[key].trim() !== initial[key].trim()) changes[key] = values[key].trim() || null;
  }
  if (values.gender !== initial.gender) changes.gender = values.gender || null;
  if (weight(values.weight) !== weight(initial.weight)) changes.weight = weight(values.weight);
  return changes;
}

export function updatePetSchema(initial: PetFormValues) {
  return petFormSchema.transform((values) => changedFields(initial, values));
}
