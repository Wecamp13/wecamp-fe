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
    <li className="group rounded-xl border bg-card text-card-foreground shadow-sm transition-all duration-200 hover:border-primary/30 hover:shadow-md">
      <div className="grid grid-cols-[auto_1fr] items-center gap-4 p-4 sm:grid-cols-[auto_1fr_auto] sm:gap-5 sm:p-5">
        <div className="shrink-0 overflow-hidden rounded-lg">
          <PetAvatar pet={pet} large />
        </div>

        <div className="min-w-0 space-y-1.5 [overflow-wrap:anywhere]">
          <h2 className="text-lg leading-6 font-semibold tracking-tight">
            {pet.name}
          </h2>

          <p className="text-sm leading-5 text-foreground/80">{identity}</p>

          {details.length > 0 && (
            <p className="text-sm leading-5 text-muted-foreground">
              {details.join(" - ")}
            </p>
          )}
        </div>

        <Link
          href={`/customer/pets/${encodeURIComponent(pet.id)}`}
          aria-label={t("view_named", { name: pet.name })}
          className={buttonVariants({
            className:
              "col-span-2 min-h-11 rounded-lg px-5 hover:bg-(--pet-hover) sm:col-span-1",
          })}
        >
          {t("view")}
        </Link>
      </div>
    </li>
  );
}
