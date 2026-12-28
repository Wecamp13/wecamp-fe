import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { ChevronRight, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PetAvatar } from "@/features/pets/components/PetAvatar";
import { useAdminPets } from "@/features/pets/hooks/use-admin-pets";
import { usePetSummary } from "@/features/pets/hooks/use-pet-summary";
import type { AdminPet } from "@/features/pets/types/pet.types";

type SelectPet = (pet: AdminPet, identity: string) => void;

function PetOption({ pet, onSelect }: { pet: AdminPet; onSelect: SelectPet }) {
  const t = useTranslations("pets.admin");
  const { identity } = usePetSummary(pet, new Date());
  const description = pet.owner ? identity + " · " + t("owner") + ": " + pet.owner.full_name : identity;
  return (
    <button type="button" onClick={() => onSelect(pet, description)}
      className="flex w-full items-center gap-3 rounded-lg p-2 text-left hover:bg-muted focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring">
      <PetAvatar pet={pet} />
      <span className="min-w-0 flex-1 wrap-anywhere text-muted-foreground">
        <strong className="block text-base text-foreground">{pet.name}</strong>
        {description}
      </span>
      <ChevronRight className="size-4 shrink-0 text-primary" aria-hidden />
    </button>
  );
}

export function AdminPetPicker({ userId, onSelect }: { userId: string; onSelect: SelectPet }) {
  const t = useTranslations("pets");
  const v = useTranslations("vaccinations");
  const [input, setInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const term = input.trim();
  useEffect(() => {
    if (term === search) return;
    const timer = setTimeout(() => {
      setPage(1);
      setSearch(term);
    }, 300);
    return () => clearTimeout(timer);
  }, [term, search]);

  const query = useAdminPets(userId, {
    page, limit: 10, sort_by: "name", sort_order: "ASC", ...(search && { search }),
  }, false);
  const loading = term !== search || query.isPending || query.isPlaceholderData;
  const { items, meta } = query.data ?? {};

  return (
    <div className="grid min-w-0 gap-3 [--pet-lavender:var(--secondary)]">
      <div className="relative">
        <Search aria-hidden className="absolute top-3.5 left-3 size-4 text-muted-foreground" />
        <Input type="search" aria-label={t("admin.hint")} placeholder={t("admin.hint")}
          className="min-h-11 pl-9" value={input} onChange={event => setInput(event.target.value)} />
      </div>
      {loading ? <p role="status">{t("admin.loading")}</p> : query.isError ? (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-2">
          {t("admin.error")}
          <Button type="button" variant="outline" onClick={() => void query.refetch()}>{v("retry")}</Button>
        </div>
      ) : !items?.length ? (
        <p role="status">{t(search ? "admin.none" : "admin.empty")}</p>
      ) : (
        <ul className="max-h-[45dvh] divide-y overflow-y-auto">
          {items.map(pet => <li key={pet.id}><PetOption pet={pet} onSelect={onSelect} /></li>)}
        </ul>
      )}
      {!loading && meta && meta.total_pages > 1 && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Button type="button" variant="outline" disabled={page === 1}
            onClick={() => setPage(page - 1)}>{v("create.previous")}</Button>
          <span>{page} / {meta.total_pages}</span>
          <Button type="button" variant="outline" disabled={page >= meta.total_pages}
            onClick={() => setPage(page + 1)}>{v("create.next")}</Button>
        </div>
      )}
    </div>
  );
}
