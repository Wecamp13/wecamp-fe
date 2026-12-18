import Link from "next/link";
import { useTranslations } from "next-intl";
import { buttonVariants } from "@/components/ui/button";
import { usePetSummary } from "../hooks/use-pet-summary";
import type { PetListItem as Pet } from "../types/pet.types";
import { PetAvatar } from "./PetAvatar";

export function PetListItem({ pet, today }: { pet: Pet; today: Date }) {
  const t = useTranslations("pets.details");
  const { identity, age, weight } = usePetSummary(pet, today);
  const details = [age, weight].filter(Boolean);

  return (
    <li className="grid grid-cols-[auto_1fr] items-start gap-4 p-4 sm:grid-cols-[auto_1fr_auto] sm:items-center sm:gap-5 sm:p-6">
      <PetAvatar pet={pet} />
      <div className="min-w-0 space-y-1 [overflow-wrap:anywhere]">
        <h2 className="text-lg leading-[26px] font-semibold">{pet.name}</h2>
        <p className="text-sm leading-[21px]">{identity}</p>
        {details.length > 0 && (
          <p className="text-sm leading-[21px] text-muted-foreground">{details.join(" · ")}</p>
        )}
      </div>
      <Link
        href={`/customer/pets/${encodeURIComponent(pet.id)}`}
        aria-label={t("view_named", { name: pet.name })}
        className={buttonVariants({
          className: "col-span-2 min-h-11 rounded-xl px-5 hover:bg-(--pet-hover) sm:col-span-1",
        })}
      >
        {t("view")}
      </Link>
    </li>
  );
}
