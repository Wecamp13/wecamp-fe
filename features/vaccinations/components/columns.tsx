import type { ColumnDef } from "@tanstack/react-table";
import { Eye, Trash2 } from "lucide-react";
import Link from "next/link";
import { useFormatter, useTranslations } from "next-intl";
import type { tableFeaturesConfig } from "@/components/table/config/table-features";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import type { VaccinationListState } from "../hooks/use-vaccination-list-state";
import type { Vaccination } from "../types/vaccination.types";

const link =
  "min-h-11 max-w-48 cursor-pointer text-left whitespace-normal wrap-anywhere text-primary underline underline-offset-4";

export function useVaccinationColumns(
  filterBy: VaccinationListState["filterBy"],
  detailsHref: (id: string) => string,
  deletion?: {
    scope: "all" | "clinic";
    open: (record: Vaccination, button: HTMLButtonElement) => void;
    disabled: boolean;
  },
): ColumnDef<typeof tableFeaturesConfig, Vaccination>[] {
  const t = useTranslations("vaccinations");
  const format = useFormatter();
  function date(value: string | null) {
    return value
      ? format.dateTime(new Date(value), {
          dateStyle: "medium",
          timeZone: "UTC",
        })
      : "—";
  }

  return [
    {
      id: "pet",
      header: t("pet"),
      cell: ({ row }) => {
        const { pet } = row.original;
        const lavender = pet.id.charCodeAt(pet.id.length - 1) % 2 === 1;

        return (
          <div className="flex items-center gap-3 [--pet-lavender:#eee8fa] dark:[--pet-lavender:var(--accent)]">
            <Avatar className="size-10 shrink-0 rounded-lg after:rounded-lg after:border-0">
              {pet.avatar_url && (
                <AvatarImage
                  src={pet.avatar_url}
                  alt=""
                  className="rounded-lg"
                />
              )}

              <AvatarFallback
                aria-hidden
                className={`rounded-lg text-base font-semibold uppercase ${
                  lavender
                    ? "bg-(--pet-lavender) text-foreground"
                    : "bg-secondary text-primary"
                }`}
              >
                {Array.from(pet.name.normalize())[0]}
              </AvatarFallback>
            </Avatar>

            <button
              type="button"
              className={link}
              aria-label={t("filterPet", { name: pet.name })}
              onClick={() => filterBy("pet_id", pet)}
            >
              {pet.name}
            </button>
          </div>
        );
      },
    },
    {
      accessorKey: "vaccine_name",
      header: t("vaccine_name"),
      cell: ({ row }) => (
        <span className="font-medium">{row.original.vaccine_name}</span>
      ),
    },
    ...(["administered_at", "next_due_at"] as const).map(
      (field): ColumnDef<typeof tableFeaturesConfig, Vaccination> => ({
        id: field,
        header: t(field),
        cell: ({ row }) => (
          <>
            <span
              aria-hidden
              className="block text-xs text-muted-foreground @3xl:hidden"
            >
              {t(field)}
            </span>
            {date(row.original[field])}
          </>
        ),
      })
    ),
    {
      id: "clinic",
      header: t("clinic"),
      cell: ({ row }) => {
        const clinic = row.original.recorded_by_clinic;
        return (
          <>
            <span
              aria-hidden
              className="block text-xs text-muted-foreground @3xl:hidden"
            >
              {t("clinic")}
            </span>
            {clinic ? (
              <button
                type="button"
                className={link}
                aria-label={t("filterClinic", { name: clinic.name })}
                onClick={() => filterBy("clinic_id", clinic)}
              >
                {clinic.name}
              </button>
            ) : (
              "—"
            )}
          </>
        );
      },
    },
    {
      id: "details",
      header: t(deletion ? "delete.actions" : "details.view"),
      cell: ({ row: { original: record } }) => (
        <div className="flex items-center justify-center gap-1">
          <Link
            href={detailsHref(record.id)}
            prefetch={false}
            title={t("details.view")}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-primary hover:bg-secondary hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:text-primary dark:hover:bg-primary/20"
            aria-label={t("details.open", {
              vaccine: record.vaccine_name,
              pet: record.pet.name,
              date: date(record.administered_at),
            })}
          >
            <Eye aria-hidden className="h-4 w-4" />
          </Link>
          {deletion && (deletion.scope === "all" || record.source === "CLINIC_RECORDED") && (
            <Button id={"delete-vaccination-" + record.id} type="button" variant="ghost" size="icon" disabled={deletion.disabled}
              className="h-8 w-8 text-destructive hover:bg-destructive/10 hover:text-destructive"
              title={t("delete.action")} aria-label={t("delete.trigger", {
                vaccine: record.vaccine_name, pet: record.pet.name, date: date(record.administered_at),
              })} onClick={event => deletion.open(record, event.currentTarget)}>
              <Trash2 aria-hidden className="h-4 w-4" />
            </Button>
          )}
        </div>
      ),
    },
  ];
}
