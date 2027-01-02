"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "@/components/ui/toast";
import { Button, buttonVariants } from "@/components/ui/button";
import { useFormatter, useTranslations } from "next-intl";
import { ApiError } from "@/lib/errors";
import { useDeletePet } from "../hooks/use-delete-pet";
import { DeletePetDialog } from "./DeletePetDialog";
import { usePetDetails } from "../hooks/use-pet-details";
import { usePetSummary } from "../hooks/use-pet-summary";
import { petIdSchema } from "../schemas/pet.schema";
import type { PetDetails as Profile } from "../types/pet.types";
import { PetAccessGuard, PetRequestError } from "./PetAccessGuard";
import { PetAvatar } from "./PetAvatar";
import { PetDetailsSkeleton } from "./PetDetailsSkeleton";
import { PetVaccinationHistory } from "./PetVaccinationHistory";

export function PetDetails({ petId }: { petId: string }) {
  const t = useTranslations("pets.details");
  if (!petIdSchema.safeParse(petId).success) {
    return <p role="alert" className="rounded-2xl border bg-card p-6">{t("invalid_id")}</p>;
  }

  return (
    <PetAccessGuard view="details" fallback={<PetDetailsSkeleton />}>
      {(userId, checking) => (
        <PetDetailsQuery key={userId + petId} userId={userId} petId={petId} checking={checking} />
      )}
    </PetAccessGuard>
  );
}

function PetDetailsQuery({ userId, petId, checking }: { userId: string; petId: string; checking: boolean }) {
  const query = usePetDetails(userId, petId);
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyPage, setHistoryPage] = useState(1);
  const [addingVaccination, setAddingVaccination] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const deletion = useDeletePet(userId, petId);
  const t = useTranslations("pets.delete");
  const checkedAnchor = useRef(false);

  useEffect(() => {
    if (checkedAnchor.current || !query.isSuccess || query.isFetching || checking) return;
    if (window.location.hash !== "#vaccination-history") return;
    const frame = requestAnimationFrame(() => {
      checkedAnchor.current = true;
      setHistoryOpen(true);
      document.getElementById("vaccination-history")?.scrollIntoView({ block: "start" });
    });
    return () => cancelAnimationFrame(frame);
  }, [checking, query.isFetching, query.isSuccess]);

  const status = deletion.error instanceof ApiError ? deletion.error.statusCode : undefined;
  if (status && deletion.error) {
    if (status === 403) return <p role="alert">{t("denied")}</p>;
    if ([400, 401, 404].includes(status)) {
      return <PetRequestError view="details" error={deletion.error} retry={() => deletion.reset()} />;
    }
  }
  const refreshing = checking || query.isFetching;
  if (deletion.isSuccess || query.isPending || (refreshing && !deletion.isPending && !addingVaccination)) {
    return <PetDetailsSkeleton />;
  }
  if (query.isError) {
    return <PetRequestError view="details" error={query.error} retry={() => void query.refetch()} />;
  }
  const { name } = query.data;
  const error = !status || status === 503 ? t("unconfirmed") : t("failed");

  async function confirm() {
    try {
      await deletion.mutateAsync();
    } catch {
      // The mutation state supplies the error displayed above or in the dialog.
      return;
    }
    toast.add({ type: "success", title: t("success", { name }) });
    router.replace("/customer/pets");
  }

  return (
    <div className="space-y-8 [overflow-wrap:anywhere]">
      <PetProfile pet={query.data} />
      <PetVaccinationHistory
        userId={userId}
        pet={query.data}
        checking={refreshing}
        creating={addingVaccination}
        onCreatingChange={setAddingVaccination}
        open={historyOpen}
        onOpenChange={setHistoryOpen}
        page={historyPage}
        onPageChange={setHistoryPage}
      />
      <section className="flex flex-col gap-4 border-t pt-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 space-y-1">
          <h2 className="text-lg font-semibold">{t("heading")}</h2>
          <p className="max-w-prose text-sm leading-6 text-muted-foreground">{t("hint", { name })}</p>
        </div>
        <Button ref={trigger} type="button" variant="outline" onClick={() => setOpen(true)}
          className="h-auto min-h-11 max-w-full rounded-xl border-destructive/60 text-wrap text-destructive hover:bg-destructive/10 hover:text-destructive sm:max-w-64">
          {t("trigger", { name })}
        </Button>
        <DeletePetDialog
          name={name}
          description={t("description", { name })}
          className="customer-shell"
          open={open}
          busy={deletion.isPending}
          error={deletion.isError ? error : undefined}
          onConfirm={confirm}
          onClose={() => { setOpen(false); deletion.reset(); }}
          returnFocus={() => trigger.current}
        />
      </section>
    </div>
  );
}

function InfoGroup({ title, rows }: {
  title: string;
  rows: [string, string | null][];
}) {
  const t = useTranslations("pets.details");
  return (
    <section className="min-w-0 space-y-4">
      <h2 className="text-2xl leading-8 font-semibold">{title}</h2>
      <dl className="divide-y rounded-2xl border bg-card">
        {rows.map(([label, value]) => (
          <div
            key={label}
            className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] items-center gap-4 px-4 py-4 [overflow-wrap:anywhere] sm:px-6"
          >
            <dt className="text-sm leading-[21px] text-muted-foreground">{label}</dt>
            <dd className={`text-right leading-[25px] ${value ? "font-medium" : "text-muted-foreground"}`}>
              {value || t("not_provided")}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function PetProfile({ pet }: { pet: Profile }) {
  const t = useTranslations("pets.details");
  const format = useFormatter();
  const edit = useTranslations("pets.edit");
  const { species, identity, age, weight } = usePetSummary(pet, new Date());
  const gender = pet.gender;
  const genderLabel = gender === "Male" || gender === "Female" || gender === "Unknown"
    ? t(`gender.${gender}`) : gender;
  // A birth date is a calendar day. Use UTC on both sides of the conversion.
  const birthday = age && pet.date_of_birth
    ? format.dateTime(new Date(pet.date_of_birth), {
        day: "2-digit", month: "2-digit", year: "numeric", timeZone: "UTC",
      })
    : null;

  return (
    <article className="space-y-8 [overflow-wrap:anywhere]">
      <header className="flex flex-wrap items-center gap-4 sm:gap-6">
        <PetAvatar pet={pet} large />
        <div className="min-w-0 flex-1 space-y-1">
          <h1 className="text-xl font-bold text-primary sm:text-2xl">{pet.name}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{identity}</p>
        </div>
        <Link href={`/customer/pets/${pet.id}/edit`}
          className={buttonVariants({ className: "min-h-11 w-full rounded-xl px-5 hover:bg-(--pet-hover) sm:w-auto" })}>
          {edit("action")}
        </Link>
      </header>
      <div className="grid gap-6 md:grid-cols-2">
        <InfoGroup title={t("identity")} rows={[
          [t("fields.name"), pet.name],
          [t("fields.species"), species],
          [t("fields.breed"), pet.breed],
          [t("fields.gender"), genderLabel],
        ]} />
        <InfoGroup title={t("physical")} rows={[
          [t("fields.birth"), birthday],
          [t("fields.age"), age || t("gender.Unknown")],
          [t("fields.weight"), weight],
          [t("fields.color"), pet.color],
        ]} />
      </div>
      <section className="space-y-4">
        <h2 className="text-2xl leading-8 font-semibold">{t("notes")}</h2>
        <p className={`rounded-2xl border bg-card p-4 leading-[25px] whitespace-pre-wrap sm:p-6 ${pet.notes?.trim() ? "" : "text-muted-foreground"}`}>
          {pet.notes?.trim() || t("no_notes")}
        </p>
      </section>
    </article>
  );
}
