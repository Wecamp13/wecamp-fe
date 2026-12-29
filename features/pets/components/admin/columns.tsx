import type { ColumnDef } from "@tanstack/react-table";
import { Eye, Trash2 } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { useTranslations } from "next-intl";
import type { tableFeaturesConfig } from "@/components/table/config/table-features";
import { usePetSummary } from "../../hooks/use-pet-summary";
import { genders } from "../../schemas/create-pet.schema";
import type { AdminPet } from "../../types/pet.types";
import { PetAvatar } from "../PetAvatar";

export type Owner = NonNullable<AdminPet["owner"]>;

function SummaryCell({
  pet,
  field,
}: {
  pet: AdminPet;
  field: "species" | "age" | "weight";
}) {
  const summary = usePetSummary(pet, new Date());
  return summary[field] ?? "—";
}

export function usePetColumns(
  onOwner: (owner: Owner) => void,
  suffix: string,
  onDelete?: (pet: AdminPet, trigger: HTMLButtonElement) => void
): ColumnDef<typeof tableFeaturesConfig, AdminPet>[] {
  const t = useTranslations("pets");
  return [
    {
      id: "name",
      header: t("details.fields.name"),
      cell: ({ row: { original: pet } }) => (
        <div className="flex items-center gap-3 [--pet-lavender:#eee8fa] dark:[--pet-lavender:var(--accent)]">
          <PetAvatar pet={pet} />
          <div className="max-w-48 whitespace-normal wrap-anywhere">
            <div className="font-semibold">{pet.name}</div>
            {pet.breed && (
              <div className="text-xs text-muted-foreground">{pet.breed}</div>
            )}
          </div>
        </div>
      ),
    },
    {
      id: "species",
      header: t("details.fields.species"),
      cell: ({ row }) => <SummaryCell pet={row.original} field="species" />,
    },
    {
      id: "gender",
      header: t("details.fields.gender"),
      cell: ({ row }) => {
        const gender = genders.find((value) => value === row.original.gender);
        return gender ? t(`details.gender.${gender}`) : "—";
      },
    },
    {
      id: "owner",
      header: t("admin.owner"),
      cell: ({
        row: {
          original: { owner },
        },
      }) =>
        owner?.full_name ? (
          <button
            type="button"
            className="min-h-11 max-w-52 cursor-pointer text-left whitespace-normal wrap-anywhere text-primary underline underline-offset-4"
            aria-label={t("admin.filterOwner", { name: owner.full_name })}
            onClick={() => onOwner(owner)}
          >
            {owner.full_name}
          </button>
        ) : (
          "—"
        ),
    },
    {
      id: "age",
      header: t("details.fields.age"),
      cell: ({ row }) => <SummaryCell pet={row.original} field="age" />,
    },
    {
      id: "weight",
      header: t("details.fields.weight"),
      cell: ({ row }) => <SummaryCell pet={row.original} field="weight" />,
    },
    {
      id: "actions",
      header: () => (
        <div className="flex justify-end">{t("admin.actions")}</div>
      ),
      cell: ({ row: { original: pet } }) => (
        <div className="flex items-center justify-end gap-1">
          {/* View */}
          <Link
            href={`/admin/pets/${pet.id}${suffix}`}
            prefetch={false}
            aria-label={t("details.view_named", { name: pet.name })}
            title={t("details.view_named", { name: pet.name })}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-primary hover:bg-secondary hover:text-primary dark:text-primary dark:hover:bg-primary/20"
          >
            <Eye aria-hidden className="h-4 w-4" />
          </Link>

          {/* Delete */}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            disabled={!onDelete}
            onClick={(event) => onDelete?.(pet, event.currentTarget)}
            aria-label={t("delete.trigger", { name: pet.name })}
            title={t("delete.trigger", { name: pet.name })}
            className="h-8 w-8 text-destructive hover:bg-destructive/10 hover:text-destructive"
          >
            <Trash2 aria-hidden className="h-4 w-4" />
          </Button>
        </div>
      ),
    },
  ];
}
