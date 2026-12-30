"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Clock, Stethoscope } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatClinicServicePrice } from "@/features/clinic-services/utils/format-clinic-service-price";

import { PUBLIC_CLINIC_SERVICES_PAGE_SIZE } from "../constants/clinic-services";
import { usePublicClinicServices } from "../hooks/use-public-clinic-services";
import type { ClinicService } from "../types/clinic.types";

const panel = "py-8 text-center";

export function PublicClinicServices({ clinicId }: { clinicId: string }) {
  const t = useTranslations("clinics.details.services");
  const [page, setPage] = useState(1);
  const query = usePublicClinicServices(
    clinicId,
    page,
    PUBLIC_CLINIC_SERVICES_PAGE_SIZE
  );
  const { data, isPending, isError, isFetching } = query;

  const lastPage = Math.max(1, data?.meta.total_pages ?? 1);
  if (data && !isFetching && page > lastPage) {
    setPage(lastPage);
  }

  return (
    <section
      id="services"
      aria-labelledby="clinic-services-heading"
      className="scroll-mt-20 rounded-lg border bg-card p-5 shadow-sm sm:p-6"
    >
      <h2
        id="clinic-services-heading"
        className="text-xl leading-8 font-semibold"
      >
        {t("heading")}
      </h2>

      {isPending || (isError && isFetching) ? (
        <ServicesSkeleton label={t("loading")} />
      ) : isError ? (
        <div className={panel}>
          <p role="alert">{t("loadError")}</p>
          <Button
            className="mt-4 min-h-11 rounded-lg"
            onClick={() => void query.refetch()}
          >
            {t("retry")}
          </Button>
        </div>
      ) : !data?.items.length ? (
        <div className={panel} role="status">
          <Stethoscope
            aria-hidden
            className="mx-auto mb-4 size-8 text-primary"
          />
          <p className="text-lg font-semibold text-balance">{t("empty")}</p>
          <p className="mt-2 text-sm leading-[21px] text-muted-foreground">
            {t("emptyHint")}
          </p>
        </div>
      ) : (
        <>
          <p className="mt-1 text-sm leading-[21px] text-muted-foreground">
            {t("hint")}
          </p>
          <ul aria-label={t("listLabel")} className="mt-3 divide-y border-y">
            {data.items.map((service) => (
              <ServiceItem key={service.id} service={service} />
            ))}
          </ul>
          {data.meta.total_pages > 1 ? (
            <ServicesPagination
              page={data.meta.page}
              pages={data.meta.total_pages}
              busy={isFetching}
              onChange={setPage}
            />
          ) : null}
        </>
      )}
    </section>
  );
}

function ServicesSkeleton({ label }: { label: string }) {
  return (
    <div role="status" aria-busy="true" className="mt-4 border-y">
      <span className="sr-only">{label}</span>
      {Array.from({ length: 3 }, (_, index) => (
        <div
          key={index}
          aria-hidden
          className="space-y-3 border-b py-5 last:border-b-0"
        >
          <Skeleton className="h-5 w-2/3 motion-reduce:animate-none" />
          <Skeleton className="h-4 w-full max-w-md motion-reduce:animate-none" />
          <Skeleton className="h-4 w-40 motion-reduce:animate-none" />
        </div>
      ))}
    </div>
  );
}

function ServiceItem({ service }: { service: ClinicService }) {
  const t = useTranslations("clinics.details.services");
  const locale = useLocale();
  const symptoms = service.symptoms?.trim() ?? "";

  return (
    <li className="group relative space-y-3 px-4 py-5 transition-colors hover:bg-secondary/50 [overflow-wrap:anywhere] sm:px-6">
      <div className="flex items-start justify-between gap-4">
        <h3 className="min-w-0 flex-1 text-lg leading-[26px] font-semibold">
          <Link
            href={`/clinics/${encodeURIComponent(
              service.clinic_id
            )}/services/${encodeURIComponent(service.id)}`}
            className="rounded-sm transition-colors group-hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {service.name}
            <span className="absolute inset-0" aria-hidden />
          </Link>
        </h3>

        <ChevronRight
          aria-hidden
          className="mt-1 size-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-1 group-hover:text-primary"
        />
      </div>

      {service.description ? (
        <p className="relative z-10 pointer-events-none text-sm leading-[21px] whitespace-pre-wrap text-muted-foreground">
          {service.description}
        </p>
      ) : null}

      {symptoms ? (
        <div className="relative z-10 pointer-events-none space-y-1">
          <p className="text-sm leading-[21px] text-muted-foreground">
            {t("symptomsLabel")}
          </p>
          <p className="text-sm leading-[21px] font-medium whitespace-pre-wrap">
            {symptoms}
          </p>
        </div>
      ) : null}

      <dl className="relative z-10 pointer-events-none flex flex-wrap items-center justify-between gap-3 border-t pt-3 sm:gap-4">
        <div>
          <dt className="sr-only">{t("duration")}</dt>
          <dd className="flex items-center gap-1.5 text-sm text-muted-foreground tabular-nums">
            <Clock aria-hidden className="size-4" />
            {t("minutes", { count: service.duration_minutes })}
          </dd>
        </div>

        <div>
          <dt className="sr-only">{t("price")}</dt>
          <dd className="text-lg leading-7 font-bold text-primary tabular-nums">
            {formatClinicServicePrice(service.price, locale)}
          </dd>
        </div>
      </dl>
    </li>
  );
}

function ServicesPagination({
  page,
  pages,
  busy,
  onChange,
}: {
  page: number;
  pages: number;
  busy: boolean;
  onChange: (page: number) => void;
}) {
  const t = useTranslations("clinics.details.services.pagination");

  return (
    <nav
      aria-label={t("label")}
      className="mt-4 flex flex-wrap items-center justify-center gap-3"
    >
      <Button
        variant="outline"
        className="size-11 rounded-lg bg-card"
        aria-label={t("previous")}
        disabled={busy || page <= 1}
        onClick={() => onChange(page - 1)}
      >
        <ChevronLeft aria-hidden />
      </Button>
      <span aria-live="polite" className="text-sm text-muted-foreground">
        {t("position", { page, pages })}
      </span>
      <Button
        variant="outline"
        className="size-11 rounded-lg bg-card"
        aria-label={t("next")}
        disabled={busy || page >= pages}
        onClick={() => onChange(page + 1)}
      >
        <ChevronRight aria-hidden />
      </Button>
    </nav>
  );
}
