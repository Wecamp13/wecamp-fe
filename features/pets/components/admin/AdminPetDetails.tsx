"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { CreateVaccinationDialog } from "@/features/vaccinations/components/CreateVaccinationDialog";
import { useFormatter, useTranslations } from "next-intl";
import { useAdminDeletePet } from "../../hooks/use-admin-delete-pet";
import { DeletePetDialog } from "../DeletePetDialog";
import { AdminPetOwnerInfo, InfoGroup } from "./AdminPetOwnerInfo";
import { Button, buttonVariants } from "@/components/ui/button";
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
        className="inline-flex min-h-11 items-center gap-2 rounded-lg text-sm font-medium text-primary hover:underline"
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
  return <PetProfile userId={userId} pet={query.data} />;
}

const card = "min-w-0 rounded-lg border border-border/30 bg-card p-4 shadow-sm dark:border-border dark:bg-card sm:p-5";

function PetProfile({ userId, pet }: { userId: string; pet: AdminPetProfile }) {
  const router = useRouter();
  const t = useTranslations("pets");
  const format = useFormatter();
  const suffix = adminPetListSuffix(useSearchParams().toString());
  const deletion = useAdminDeletePet(userId, () => router.replace("/admin/pets" + suffix));
  const summary = usePetSummary(pet, new Date());
  const gender = genders.find((value) => value === pet.gender);
  const birthday = summary.age && pet.date_of_birth
    ? format.dateTime(new Date(pet.date_of_birth), { dateStyle: "medium", timeZone: "UTC" })
    : null;
  return (
    <article className="space-y-5 wrap-anywhere">
      <header className={card + " flex flex-wrap items-center gap-4 [--pet-lavender:#eee8fa] dark:[--pet-lavender:var(--accent)]"}>
        <PetAvatar pet={pet} large />
        <div className="min-w-0 flex-1">
          <h1 className="text-xl font-bold text-primary sm:text-2xl">{pet.name}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{summary.identity}</p>
        </div>
        <div className="flex w-full flex-wrap gap-2 sm:w-auto">
          <CreateVaccinationDialog userId={userId} pet={pet} identity={summary.identity} />
          <Link
            href={`/admin/pets/${pet.id}/edit${suffix}`}
            className={buttonVariants({ variant: "outline", className: "min-h-11" })}
          >
            {t("edit.action")}
          </Link>
          <Button type="button" variant="destructive" className="min-h-11"
            disabled={deletion.isSuccess} onClick={(event) => deletion.open(pet, event.currentTarget)}>
            {t("admin.deleteAction")}
          </Button>
        </div>
      </header>
      <DeletePetDialog {...deletion.dialog} />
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
          {pet.owner && <AdminPetOwnerInfo owner={pet.owner} />}
          <section className={card}>
            <h2 className="mb-2 text-base font-semibold">{t("details.notes")}</h2>
            <p className="text-sm whitespace-pre-wrap">{pet.notes?.trim() || t("details.no_notes")}</p>
          </section>
        </div>
      </div>
    </article>
  );
}
