import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import type { PetListItem } from "../types/pet.types";

export function PetAvatar({ pet, large = false }: { pet: Pick<PetListItem, "id" | "name" | "avatar_url">; large?: boolean }) {
  const lavender = pet.id.charCodeAt(pet.id.length - 1) % 2 === 1;
  const size = large ? "size-16 sm:size-20" : "size-[52px] sm:size-16";

  return (
    <Avatar className={`${size} rounded-2xl after:rounded-2xl after:border-0`}>
      {pet.avatar_url && <AvatarImage src={pet.avatar_url} alt="" className="rounded-2xl" />}
      <AvatarFallback
        aria-hidden
        className={`rounded-2xl font-semibold uppercase ${large ? "text-2xl" : "text-xl"} ${lavender
          ? "bg-(--pet-lavender) text-foreground"
          : "bg-secondary text-primary"}`}
      >
        {Array.from(pet.name.normalize())[0]}
      </AvatarFallback>
    </Avatar>
  );
}
