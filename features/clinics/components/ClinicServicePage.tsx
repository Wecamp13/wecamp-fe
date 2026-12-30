"use client";

import Link from "next/link";
import { Clock, MapPin } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { z } from "zod";

import { Button, buttonVariants } from "@/components/ui/button";
import { VisitRequest } from "@/features/appointments/components/VisitRequest";
import { formatClinicServicePrice } from "@/features/clinic-services/utils/format-clinic-service-price";
import { ApiError } from "@/lib/errors";
import { cn } from "@/lib/utils";

import { useClinicDetails } from "../hooks/use-clinic-details";
import { usePublicClinicService } from "../hooks/use-public-clinic-service";
import type { Clinic, ClinicService } from "../types/clinic.types";
import { formatClinicLocation } from "../utils/format-clinic-location";
import { ClinicServiceSkeleton } from "./ClinicServiceSkeleton";
import { ClinicBreadcrumb } from "./public/ClinicBreadcrumb";
import { ClinicMessageLayout } from "./public/ClinicMessageLayout";

const card = "rounded-lg border bg-card p-5 shadow-sm sm:p-6";

function isUnavailable(error: unknown) {
  return (
    error instanceof ApiError &&
    (error.statusCode === 400 || error.statusCode === 404)
  );
}

export default function ClinicServicePage({
  clinicId,
  serviceId,
}: {
  clinicId: string;
  serviceId: string;
}) {
  const t = useTranslations("clinics.servicePage");
  const td = useTranslations("clinics.details");
  const validClinic = z.uuid().safeParse(clinicId).success;
  const validIds = validClinic && z.uuid().safeParse(serviceId).success;
  const clinic = useClinicDetails(validIds ? clinicId : "", { skipAuth: true });
  const service = usePublicClinicService(
    validIds ? clinicId : "",
    validIds ? serviceId : "",
  );

  const clinicGone = !validClinic || isUnavailable(clinic.error);

  if (clinicGone || !validIds || isUnavailable(service.error)) {
    const clinicHref = `/clinics/${encodeURIComponent(clinicId)}`;
    return (
      <ClinicMessageLayout
        backHref={clinicGone ? "/clinics" : clinicHref}
        backLabel={clinicGone ? td("back") : t("backToClinic")}
      >
        <div role="status">
          <h1 className="text-lg font-semibold text-balance">
            {clinicGone ? td("notFound") : t("unavailable")}
          </h1>
          <p className="mt-2 text-sm leading-[21px] text-muted-foreground">
            {clinicGone ? td("notFoundHint") : t("unavailableHint")}
          </p>
        </div>
        {!clinicGone && (
          <Link
            href={`${clinicHref}#services`}
            className={buttonVariants({ className: "mt-6 min-h-11 rounded-lg" })}
          >
            {t("otherServices")}
          </Link>
        )}
      </ClinicMessageLayout>
    );
  }

  const queries = [clinic, service];

  if (queries.some((q) => q.isPending || (q.isError && q.isFetching))) {
    return <ClinicServiceSkeleton />;
  }

  if (!clinic.data || !service.data) {
    return (
      <ClinicMessageLayout backHref="/clinics" backLabel={td("back")}>
        <p role="alert">{t("loadError")}</p>
        <Button
          className="mt-4 min-h-11 rounded-lg"
          onClick={() => {
            for (const query of queries) {
              if (query.isError) void query.refetch();
            }
          }}
        >
          {td("retry")}
        </Button>
      </ClinicMessageLayout>
    );
  }

  return <ServiceContent clinic={clinic.data} service={service.data} />;
}

function ServiceContent({
  clinic,
  service,
}: {
  clinic: Clinic;
  service: ClinicService;
}) {
  const td = useTranslations("clinics.details");
  const locale = useLocale();

  return (
    <article className="-mx-4 -mt-4 [overflow-wrap:anywhere] md:-mx-6 md:-mt-6">
      <header className="bg-primary text-primary-foreground">
        <div className="mx-auto w-full max-w-6xl px-4 pt-6 pb-8 sm:pb-10 sm:px-6 lg:px-8">
          <ClinicBreadcrumb
            parents={[{ label: clinic.name, href: `/clinics/${clinic.id}` }]}
            current={service.name}
          />
          <h1 className="mt-5 text-2xl font-bold tracking-tight text-balance sm:text-3xl">
            {service.name}
          </h1>
          <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm sm:text-base">
            <p className="text-xl font-bold tabular-nums sm:text-2xl">
              {formatClinicServicePrice(service.price, locale)}
            </p>
            <p className="flex items-center gap-2 tabular-nums">
              <Clock aria-hidden className="size-4 shrink-0" />
              {td("services.minutes", { count: service.duration_minutes })}
            </p>
            <p className="flex items-center gap-2">
              <MapPin aria-hidden className="size-4 shrink-0" />
              {clinic.name}
            </p>
          </div>
        </div>
      </header>

      <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-8 sm:px-6 sm:pb-12 lg:px-8">
        <div className={card}>
          <ServiceInformation service={service} />
          <ServiceClinic clinic={clinic} />
        </div>
        <section className={card}>
          <VisitRequest clinic={clinic} service={service} />
        </section>
      </div>
    </article>
  );
}

function ServiceInformation({ service }: { service: ClinicService }) {
  const t = useTranslations("clinics.servicePage");
  const td = useTranslations("clinics.details");
  const symptoms = [
    ...new Set(
      (service.symptoms ?? "")
        .split(/[,;\n]/)
        .map((item) => item.trim())
        .filter(Boolean),
    ),
  ];

  if (!service.description && !symptoms.length) return null;

  return (
    <section aria-labelledby="service-about-heading">
      <h2
        id="service-about-heading"
        className="text-xl leading-8 font-semibold"
      >
        {t("about")}
      </h2>
      {service.description && (
        <p className="mt-3 max-w-[70ch] text-[15px] leading-[25px] whitespace-pre-wrap">
          {service.description}
        </p>
      )}
      {symptoms.length > 0 && (
        <>
          <h3 className="mt-6 font-semibold">{td("services.symptomsLabel")}</h3>
          <ul className="mt-3 flex flex-wrap gap-2">
            {symptoms.map((item) => (
              <li
                key={item}
                className="rounded bg-secondary px-2.5 py-1 text-sm text-secondary-foreground"
              >
                {item}
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

function ServiceClinic({ clinic }: { clinic: Clinic }) {
  const t = useTranslations("clinics.servicePage");
  const location = formatClinicLocation(clinic);

  return (
    <section
      aria-labelledby="service-clinic-heading"
      className="flex flex-wrap items-center gap-4 not-first:mt-6 not-first:border-t not-first:pt-6"
    >
      <div className="min-w-0 flex-[1_1_240px]">
        <p className="text-[13px] leading-[18px] text-muted-foreground">
          {t("offeredBy")}
        </p>
        <h2 id="service-clinic-heading" className="mt-0.5 text-lg font-semibold">
          {clinic.name}
        </h2>
        {location && (
          <p className="text-sm leading-[21px] text-muted-foreground">
            {location}
          </p>
        )}
        {clinic.phone && (
          <p className="text-sm leading-[21px] text-muted-foreground">
            {clinic.phone}
          </p>
        )}
      </div>
      <Link
        href={`/clinics/${clinic.id}`}
        className={cn(
          buttonVariants({ variant: "outline" }),
          "min-h-11 rounded-lg",
        )}
      >
        {t("viewClinic")}
      </Link>
    </section>
  );
}
