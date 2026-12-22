"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { useAdminPetDetails } from "../../hooks/use-admin-pet-details";
import { adminPetListSuffix } from "../../hooks/use-admin-pet-list-state";
import { usePetSummary } from "../../hooks/use-pet-summary";
import { genders } from "../../schemas/create-pet.schema";
import { petIdSchema, type AdminPetProfile } from "../../schemas/pet.schema";
import { PetAvatar } from "../PetAvatar";
import { PetDetailsSkeleton } from "../PetDetailsSkeleton";
import { AdminPetAccessGuard, AdminPetError } from "./AdminPetAccessGuard";

export function AdminPetDetails({ petId }: { petId: string }) {
  const t = useTranslations("pets");
  const params = useSearchParams();
  const id = petIdSchema.safeParse(petId.toLowerCase());
  return (
    <div className="w-full min-w-0 space-y-5 p-3">
      <Link
        href={"/admin/pets" + adminPetListSuffix(params.toString())}
        className="inline-flex min-h-11 items-center gap-2 rounded-lg font-medium text-[#853653] hover:underline dark:text-[#F7E6EB]"
      >
        <ArrowLeft aria-hidden className="size-4" />
        {t("admin.back")}
      </Link>
      <AdminPetAccessGuard>
        {(userId, checking) => id.success ? (
          <PetDetailsQuery key={userId + ":" + id.data} userId={userId} petId={id.data} checking={checking} />
        ) : <p role="alert">{t("details.invalid_id")}</p>}
      </AdminPetAccessGuard>
    </div>
  );
}

function PetDetailsQuery({ userId, petId, checking }: { userId: string; petId: string; checking: boolean }) {
  const query = useAdminPetDetails(userId, petId, checking);
  if (checking || query.isPending) return <PetDetailsSkeleton />;
  if (query.isError) {
    return <AdminPetError view="details" error={query.error} retry={() => void query.refetch()} />;
  }
  return <PetProfile pet={query.data} />;
}

const card = "min-w-0 rounded-lg border border-[#8F7D88]/30 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-[#1c1f26] sm:p-5";

function InfoGroup({ title, rows }: { title: string; rows: [string, string | null][] }) {
  const t = useTranslations("pets.details");
  return (
    <section className={card}>
      <h2 className="mb-2 text-base font-semibold">{title}</h2>
      <dl className="divide-y">
        {rows.map(([label, value]) => (
          <div key={label} className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-3 py-3">
            <dt className="text-sm text-muted-foreground">{label}</dt>
            <dd className="text-right text-sm font-medium">{value?.trim() || t("not_provided")}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function PetProfile({ pet }: { pet: AdminPetProfile }) {
  const t = useTranslations("pets");
  const format = useFormatter();
  const summary = usePetSummary(pet, new Date());
  const gender = genders.find((value) => value === pet.gender);
  const birthday = summary.age && pet.date_of_birth
    ? format.dateTime(new Date(pet.date_of_birth), { dateStyle: "medium", timeZone: "UTC" })
    : null;
  return (
    <article className="space-y-5 wrap-anywhere">
      <header className={card + " flex flex-wrap items-center gap-4 [--pet-lavender:#eee8fa] dark:[--pet-lavender:#403351]"}>
        <PetAvatar pet={pet} large />
        <div className="min-w-0 flex-1">
          <h1 className="text-xl font-bold text-[#853653] sm:text-2xl dark:text-[#F7E6EB]">{pet.name}</h1>
          <p className="text-sm text-muted-foreground">{summary.identity}</p>
        </div>
        <div className="w-full space-y-2 sm:w-auto">
          <div className="flex flex-wrap gap-2">
            <Button disabled variant="outline" className="min-h-11">{t("edit.action")}</Button>
            <Button disabled variant="destructive" className="min-h-11">{t("admin.deleteAction")}</Button>
          </div>
          <p className="text-xs text-muted-foreground">{t("admin.actionsPending")}</p>
        </div>
      </header>
      <div className="grid items-start gap-5 lg:grid-cols-[3fr_2fr]">
        <InfoGroup title={t("admin.petInfo")} rows={[
          [t("details.fields.name"), pet.name],
          [t("details.fields.species"), summary.species],
          [t("details.fields.breed"), pet.breed],
          [t("details.fields.gender"), gender ? t(`details.gender.${gender}`) : pet.gender],
          [t("details.fields.birth"), birthday],
          [t("details.fields.age"), summary.age],
          [t("details.fields.weight"), summary.weight],
          [t("details.fields.color"), pet.color],
        ]} />
        <div className="min-w-0 space-y-5">
          {pet.owner && <InfoGroup title={t("admin.ownerInfo")} rows={[
            [t("admin.ownerName"), pet.owner.full_name],
            [t("admin.ownerEmail"), pet.owner.email],
            [t("admin.ownerPhone"), pet.owner.phone],
          ]} />}
          <section className={card}>
            <h2 className="mb-2 text-base font-semibold">{t("details.notes")}</h2>
            <p className="text-sm whitespace-pre-wrap">{pet.notes?.trim() || t("details.no_notes")}</p>
          </section>
        </div>
      </div>
    </article>
  );
}
