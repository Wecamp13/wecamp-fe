import type { ColumnDef } from "@tanstack/react-table";
import { useFormatter, useTranslations } from "next-intl";
import type { tableFeaturesConfig } from "@/components/table/config/table-features";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import type { VaccinationListState } from "../hooks/use-vaccination-list-state";
import type { Vaccination } from "../types/vaccination.types";

const link = "min-h-11 max-w-48 cursor-pointer text-left whitespace-normal wrap-anywhere text-primary underline underline-offset-4";

export function useVaccinationColumns(
  filterBy: VaccinationListState["filterBy"],
): ColumnDef<typeof tableFeaturesConfig, Vaccination>[] {
  const t = useTranslations("vaccinations");
  const format = useFormatter();
  function date(value: string | null) {
    return value ? format.dateTime(new Date(value), { dateStyle: "medium", timeZone: "UTC" }) : "—";
  }

  return [
    {
      id: "pet",
      header: t("pet"),
      cell: ({ row }) => {
        const { pet } = row.original;
        return (
          <div className="flex items-center gap-2">
            <Avatar>
              {pet.avatar_url && <AvatarImage src={pet.avatar_url} alt="" />}
              <AvatarFallback aria-hidden>{Array.from(pet.name)[0]}</AvatarFallback>
            </Avatar>
            <button type="button" className={link} aria-label={t("filterPet", { name: pet.name })}
              onClick={() => filterBy("pet_id", pet)}>{pet.name}</button>
          </div>
        );
      },
    },
    { accessorKey: "vaccine_name", header: t("vaccine_name") },
    { id: "administered_at", header: t("administered_at"), cell: ({ row }) => date(row.original.administered_at) },
    { id: "next_due_at", header: t("next_due_at"), cell: ({ row }) => date(row.original.next_due_at) },
    { id: "source", header: t("source"), cell: ({ row }) => t(row.original.source) },
    { id: "location", header: t("location"), cell: ({ row }) => row.original.administering_clinic_name ?? "—" },
    {
      id: "clinic",
      header: t("clinic"),
      cell: ({ row }) => {
        const clinic = row.original.recorded_by_clinic;
        return clinic ? (
          <button type="button" className={link} aria-label={t("filterClinic", { name: clinic.name })}
            onClick={() => filterBy("clinic_id", clinic)}>{clinic.name}</button>
        ) : "—";
      },
    },
  ];
}
