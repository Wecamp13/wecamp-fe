import { useFormatter, useTranslations } from "next-intl";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import type { PetListItem as Pet } from "../types/pet.types";
import { knownSpecies, petAge } from "../utils/pet-format";

export function PetListItem({ pet, today }: { pet: Pet; today: Date }) {
  const t = useTranslations("pets");
  const format = useFormatter();
  const species = knownSpecies(pet.species);
  const age = petAge(pet.date_of_birth, today);
  const identity = [species ? t(`species.${species}`) : pet.species, pet.breed].filter(Boolean);
  const details = [
    age && t(`age.${age.unit}`, { count: age.count }),
    pet.weight !== null && format.number(pet.weight, {
      style: "unit", unit: "kilogram", maximumFractionDigits: 3,
    }),
  ].filter(Boolean);
  const lavender = pet.id.charCodeAt(pet.id.length - 1) % 2 === 1;

  return (
    <li className="flex items-start gap-4 p-4 sm:items-center sm:gap-5 sm:p-6">
      <Avatar className="size-[52px] rounded-2xl after:rounded-2xl after:border-0 sm:size-16">
        {pet.avatar_url && <AvatarImage src={pet.avatar_url} alt="" className="rounded-2xl" />}
        <AvatarFallback
          aria-hidden
          className={`rounded-2xl text-xl font-semibold uppercase ${lavender
            ? "bg-(--pet-lavender) text-foreground"
            : "bg-secondary text-primary"}`}
        >
          {Array.from(pet.name.normalize())[0]}
        </AvatarFallback>
      </Avatar>
      <div className="min-w-0 space-y-1 [overflow-wrap:anywhere]">
        <h2 className="text-lg leading-[26px] font-semibold">{pet.name}</h2>
        <p className="text-sm leading-[21px]">{identity.join(" · ")}</p>
        {details.length > 0 && (
          <p className="text-sm leading-[21px] text-muted-foreground">{details.join(" · ")}</p>
        )}
      </div>
    </li>
  );
}
