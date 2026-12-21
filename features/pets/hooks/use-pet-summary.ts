import { useFormatter, useTranslations } from "next-intl";
import type { PetListItem } from "../types/pet.types";
import { knownSpecies, petAge } from "../utils/pet-format";

export function usePetSummary(
  pet: Pick<PetListItem, "species" | "breed" | "date_of_birth" | "weight">,
  today: Date,
) {
  const t = useTranslations("pets");
  const format = useFormatter();
  const known = knownSpecies(pet.species);
  const species = known ? t(`species.${known}`) : pet.species;
  const age = petAge(pet.date_of_birth, today);

  return {
    species,
    identity: [species, pet.breed].filter(Boolean).join(" · "),
    age: age && t(`age.${age.unit}`, { count: age.count }),
    weight: pet.weight === null ? null : format.number(pet.weight, {
      style: "unit", unit: "kilogram", maximumFractionDigits: 3,
    }),
  };
}
