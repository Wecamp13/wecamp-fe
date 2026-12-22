import { genders, type PetFormValues } from "../schemas/create-pet.schema";
import type { PetDetails } from "../types/pet.types";
import { knownSpecies } from "./pet-format";

export function petFormValues(pet: Omit<PetDetails, "owner">): PetFormValues {
  const species = knownSpecies(pet.species);
  return {
    name: pet.name,
    species: species ?? "Other",
    species_other: species ? "" : pet.species,
    breed: pet.breed ?? "",
    gender: genders.find((value) => value === pet.gender) ?? "",
    date_of_birth: pet.date_of_birth ?? "",
    weight: pet.weight?.toString() ?? "",
    color: pet.color ?? "",
    notes: pet.notes ?? "",
  };
}
