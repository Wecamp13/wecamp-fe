import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import type { PetListItem } from "../types/pet.types";

export function PetAvatar({
  pet,
  large = false,
}: {
  pet: Pick<PetListItem, "id" | "name" | "avatar_url">;
  large?: boolean;
}) {
  const lavender = pet.id.charCodeAt(pet.id.length - 1) % 2 === 1;
  const size = large ? "size-16 sm:size-20" : "size-10";
  const radius = large ? "rounded-2xl" : "rounded-lg";

  return (
    <Avatar
      className={`${size} shrink-0 ${radius} after:${radius} after:border-0`}
    >
      {pet.avatar_url && (
        <AvatarImage src={pet.avatar_url} alt="" className={radius} />
      )}

      <AvatarFallback
        aria-hidden
        className={`font-semibold uppercase ${radius} ${
          large ? "text-2xl" : "text-base"
        } ${
          lavender
            ? "bg-(--pet-lavender) text-foreground"
            : "bg-secondary text-primary"
        }`}
      >
        {Array.from(pet.name.normalize())[0]}
      </AvatarFallback>
    </Avatar>
  );
}
