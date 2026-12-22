"use client";

import Link from "next/link";
import { ArrowLeft, MapPin } from "lucide-react";
import { useTranslations } from "next-intl";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/errors";

import { useClinicDetails } from "../hooks/use-clinic-details";
import type { Clinic } from "../types/clinic.types";
import { ClinicDetailsSkeleton } from "./ClinicDetailsSkeleton";
import { ClinicLogo } from "./ClinicLogo";
import { PublicClinicServices } from "./PublicClinicServices";

const panel = "rounded-2xl border bg-card p-6 text-center sm:p-12";

function locationText(clinic: Clinic) {
  return [clinic.address, clinic.city].filter(Boolean).join(", ");
}

function BackLink({ label }: { label: string }) {
  return (
    <Link
      href="/clinics"
      className="inline-flex min-h-11 items-center gap-2 rounded-lg text-sm font-medium text-primary hover:underline"
    >
      <ArrowLeft aria-hidden className="size-4" />
      {label}
    </Link>
  );
}

function UnavailablePanel({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className={panel} role="status">
      <h1 className="text-lg font-semibold text-balance">{title}</h1>
      {hint && (
        <p className="mt-2 text-sm leading-[21px] text-muted-foreground">
          {hint}
        </p>
      )}
    </div>
  );
}

export default function ClinicDetailsPage({ clinicId }: { clinicId: string }) {
  const t = useTranslations("clinics.details");
  const validId = z.uuid().safeParse(clinicId).success;
  const query = useClinicDetails(validId ? clinicId : "", { skipAuth: true });
  const { data, isPending, isError, isFetching, error } = query;

  const status = error instanceof ApiError ? error.statusCode : undefined;
  const unavailable = !validId || status === 400 || status === 404;

  return (
    <section className="mx-auto w-full max-w-7xl space-y-6 px-4 py-8 sm:space-y-8 sm:px-6 sm:py-12 lg:px-8">
      <BackLink label={t("back")} />

      {unavailable ? (
        <UnavailablePanel
          title={t(validId ? "notFound" : "invalid")}
          hint={t("notFoundHint")}
        />
      ) : isPending || (isError && isFetching) ? (
        <ClinicDetailsSkeleton />
      ) : isError ? (
        <div className={panel}>
          <p role="alert">{t("loadError")}</p>
          <Button
            className="mt-4 min-h-11 rounded-xl hover:bg-(--pet-hover)"
            onClick={() => void query.refetch()}
          >
            {t("retry")}
          </Button>
        </div>
      ) : data ? (
        <>
          <ClinicProfile clinic={data} />
          <PublicClinicServices clinicId={clinicId} />
        </>
      ) : null}
    </section>
  );
}

function ClinicProfile({ clinic }: { clinic: Clinic }) {
  const t = useTranslations("clinics.details");
  const location = locationText(clinic);

  return (
    <article className="space-y-6 [overflow-wrap:anywhere] sm:space-y-8">
      <header className="flex flex-col gap-5 rounded-2xl border bg-card p-6 sm:flex-row sm:items-start sm:gap-6 sm:p-8">
        <ClinicLogo clinic={clinic} size="lg" />
        <div className="min-w-0 flex-1 space-y-3">
          <h1 className="text-[2rem] leading-10 font-bold text-balance">
            {clinic.name}
          </h1>
          {location && (
            <p className="flex items-start gap-2 text-sm leading-[21px] text-muted-foreground">
              <MapPin
                aria-hidden
                className="mt-0.5 size-4 shrink-0 text-primary"
              />
              <span>{location}</span>
            </p>
          )}
        </div>
      </header>

      {clinic.description && (
        <section className="space-y-4">
          <h2 className="text-xl leading-8 font-semibold">{t("about")}</h2>
          <p className="rounded-2xl border bg-card p-4 leading-[25px] whitespace-pre-wrap sm:p-6">
            {clinic.description}
          </p>
        </section>
      )}

      {(clinic.phone || clinic.email || clinic.address || clinic.city) && (
        <section className="space-y-4">
          <h2 className="text-xl leading-8 font-semibold">{t("contact")}</h2>
          <dl className="divide-y rounded-2xl border bg-card">
            {clinic.phone && (
              <ContactRow label={t("phone")} value={clinic.phone} />
            )}
            {clinic.email && (
              <ContactRow label={t("email")} value={clinic.email} />
            )}
            {clinic.address && (
              <ContactRow label={t("address")} value={clinic.address} />
            )}
            {clinic.city && <ContactRow label={t("city")} value={clinic.city} />}
          </dl>
        </section>
      )}
    </article>
  );
}

function ContactRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid gap-1 px-4 py-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] sm:items-center sm:gap-4 sm:px-6">
      <dt className="text-sm leading-[21px] text-muted-foreground">{label}</dt>
      <dd className="leading-[25px] font-medium sm:text-right">{value}</dd>
    </div>
  );
}
