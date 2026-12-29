"use client";

import type { ReactNode } from "react";
import { ArrowLeft, Trash2 } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useFormatter, useTranslations } from "next-intl";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { knownSpecies } from "@/features/pets/utils/pet-format";
import { ApiError } from "@/lib/errors";
import { useAuthStore } from "@/stores/use-auth-store";
import { areas } from "../constants/vaccination.constants";
import { useDeleteVaccination } from "../hooks/use-delete-vaccination";
import { EditVaccinationDialog } from "./EditVaccinationDialog";
import { DeleteVaccinationDialog } from "./DeleteVaccinationDialog";
import { useVaccinationDetails } from "../hooks/use-vaccination-details";
import { vaccinationHref } from "../hooks/use-vaccination-list-state";
import { vaccinationIdSchema } from "../schemas/vaccination-details.schema";
import { listStateSchema } from "../schemas/vaccination-filter.schema";
import type { Area, VaccinationDetails, VaccinationScope } from "../types/vaccination.types";

function DetailsSkeleton() {
  const t = useTranslations("vaccinations.details");
  return (
    <div role="status" className="space-y-6">
      <span className="sr-only">{t("loading")}</span>
      <Skeleton className="h-14 w-56 max-w-full" />
      <div className="grid gap-6 lg:grid-cols-2">
        <Skeleton className="h-64" />
        <Skeleton className="h-64" />
      </div>
    </div>
  );
}

function DetailGroup({ title, rows }: { title: string; rows: [string, string][] }) {
  return (
    <section className="min-w-0 space-y-3">
      <h2 className="text-xl font-semibold">{title}</h2>
      <dl className="divide-y rounded-2xl border bg-card">
        {rows.map(([label, value]) => (
          <div key={label} className="grid gap-1 px-4 py-4 sm:grid-cols-2 sm:items-center sm:gap-4 sm:px-5">
            <dt className="text-sm text-muted-foreground">{label}</dt>
            <dd className="font-medium sm:text-right">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function RecordDetails({ record, children }: { record: VaccinationDetails; children: ReactNode }) {
  const t = useTranslations("vaccinations");
  const species = useTranslations("pets.species");
  const format = useFormatter();
  const { pet } = record;
  const kind = knownSpecies(pet.species);
  const missing = t("details.missing");
  function date(value: string) {
    return format.dateTime(new Date(value), { dateStyle: "medium", timeZone: "UTC" });
  }
  function timestamp(value: string) {
    return format.dateTime(new Date(value), { dateStyle: "medium", timeStyle: "short" });
  }

  return (
    <article className="space-y-7">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 flex-1 basis-52 items-center gap-4">
          <Avatar className="size-14 rounded-2xl after:rounded-2xl">
            {pet.avatar_url && <AvatarImage src={pet.avatar_url} alt="" className="rounded-2xl" />}
            <AvatarFallback className="rounded-2xl text-xl font-semibold uppercase" aria-hidden>
              {Array.from(pet.name)[0]}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <h2 className="text-xl font-semibold">{pet.name}</h2>
            <p className="text-muted-foreground">{kind ? species(kind) : pet.species}</p>
          </div>
        </div>
        {children}
      </header>
      <div className="grid gap-6 lg:grid-cols-2">
        <DetailGroup title={t("details.vaccination")} rows={[
          [t("vaccine_name"), record.vaccine_name],
          [t("details.batch"), record.batch_number?.trim() || missing],
          [t("administered_at"), date(record.administered_at)],
          [t("next_due_at"), record.next_due_at ? date(record.next_due_at) : missing],
        ]} />
        <DetailGroup title={t("details.record")} rows={[
          [t("source"), t(record.source)],
          [t("location"), record.administering_clinic_name?.trim() || missing],
          [t("clinic"), record.recorded_by_clinic?.name || missing],
          [t("details.medicalRecord"), record.medical_record_id ?? missing],
        ]} />
      </div>
      <section className="space-y-3">
        <h2 className="text-xl font-semibold">{t("details.notes")}</h2>
        <p className="rounded-2xl border bg-card p-4 leading-relaxed whitespace-pre-wrap sm:p-5">
          {record.notes?.trim() || missing}
        </p>
      </section>
      <dl className="flex flex-wrap gap-x-8 gap-y-2 text-sm text-muted-foreground">
        <div className="flex flex-wrap gap-2">
          <dt>{t("created_at")}</dt>
          <dd><time dateTime={record.created_at}>{timestamp(record.created_at)}</time></dd>
        </div>
        <div className="flex flex-wrap gap-2">
          <dt>{t("details.updated")}</dt>
          <dd><time dateTime={record.updated_at}>{timestamp(record.updated_at)}</time></dd>
        </div>
      </dl>
    </article>
  );
}

function petHistoryHref(petId: string) {
  return "/customer/pets/" + petId + "#vaccination-history";
}

function DetailsContent({ userId, scope, query, backHref }: {
  userId: string; scope: VaccinationScope; query: ReturnType<typeof useVaccinationDetails>; backHref: string;
}) {
  const t = useTranslations("vaccinations");
  const router = useRouter();
  const deletion = useDeleteVaccination(userId, scope, petId => {
    router.replace(scope === areas.customer.scope ? petHistoryHref(petId) : backHref);
  });
  if (query.isPending) return <DetailsSkeleton />;
  if (query.isError) {
    const status = query.error instanceof ApiError ? query.error.statusCode : undefined;
    const messages: Record<number, string> = {
      400: t("details.invalid"),
      401: t("expired"),
      403: t("details.forbidden"),
      404: t("details.notFound"),
    };
    const message = status && messages[status];
    return (
      <div className="space-y-4 rounded-2xl border bg-card p-6 text-center">
        <p role="alert">{message || t("details.error")}</p>
        {!message && (
          <Button className="min-h-11" disabled={query.isFetching} onClick={() => void query.refetch()}>
            {t("retry")}
          </Button>
        )}
      </div>
    );
  }
  const record = query.data;
  const canEdit = scope !== "mine" && record.can_edit;
  return (
    <RecordDetails record={record}>
      {(canEdit || record.can_delete) && (
        <div className="flex w-full flex-wrap gap-3 sm:w-auto sm:justify-end [&>button]:grow sm:[&>button]:grow-0">
          {canEdit && <EditVaccinationDialog userId={userId} scope={scope} record={record}
            disabled={deletion.isSuccess || query.isFetching} reload={() => void query.refetch()} />}
          {record.can_delete && (
            <>
              <Button type="button" variant="destructive" className="min-h-11"
                disabled={deletion.isSuccess} onClick={event => deletion.open(record, event.currentTarget)}>
                <Trash2 aria-hidden />{t("delete.action")}
              </Button>
              <DeleteVaccinationDialog {...deletion.dialog} />
            </>
          )}
        </div>
      )}
    </RecordDetails>
  );
}

export function VaccinationDetailsPage({ area }: { area: Area }) {
  const t = useTranslations("vaccinations.details");
  const { id } = useParams<{ id: string }>();
  const params = useSearchParams();
  const state = listStateSchema.parse(Object.fromEntries(params));
  const { user, status, roles } = useAuthStore();
  const { role, scope } = areas[area];
  const recordId = vaccinationIdSchema.safeParse(id);
  const canView = status !== "loading" && user && roles.includes(role) && recordId.success;
  const query = useVaccinationDetails(canView ? user.id : "", scope, recordId.data ?? "");
  const pet = canView && query.isSuccess ? query.data.pet : undefined;
  const pets = useTranslations("pets.details");
  const customer = area === "customer";
  const backHref = customer
    ? pet ? petHistoryHref(pet.id) : "/customer/pets"
    : vaccinationHref(area, state);
  const backLabel = customer
    ? pet ? t("backToPet", { name: pet.name }) : pets("back")
    : t("back");

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 p-3 wrap-anywhere sm:p-5">
      <Link href={backHref}
        className="inline-flex min-h-11 items-center gap-2 rounded-lg text-sm font-medium text-primary hover:underline focus-visible:ring-2">
        <ArrowLeft className="size-4" aria-hidden />{backLabel}
      </Link>
      <h1 className="text-2xl font-bold text-primary sm:text-3xl">{t("title")}</h1>
      {status === "loading" ? <DetailsSkeleton /> : !user || !roles.includes(role) ? (
        <p role="alert">{t("forbidden")}</p>
      ) : !recordId.success ? (
        <p role="alert">{t("invalid")}</p>
      ) : (
        <DetailsContent key={user.id + scope + recordId.data} userId={user.id} scope={scope}
          query={query} backHref={backHref} />
      )}
    </div>
  );
}
