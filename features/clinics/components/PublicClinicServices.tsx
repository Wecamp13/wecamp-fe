"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, Stethoscope } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatClinicServicePrice } from "@/features/clinic-services/utils/format-clinic-service-price";

import { PUBLIC_CLINIC_SERVICES_PAGE_SIZE } from "../constants/clinic-services";
import { usePublicClinicServices } from "../hooks/use-public-clinic-services";
import type { ClinicService } from "../types/clinic.types";

const panel = "rounded-2xl border bg-card p-6 text-center sm:p-12";

export function PublicClinicServices({ clinicId }: { clinicId: string }) {
  const t = useTranslations("clinics.details.services");
  const [page, setPage] = useState(1);
  const query = usePublicClinicServices(
    clinicId,
    page,
    PUBLIC_CLINIC_SERVICES_PAGE_SIZE,
  );
  const { data, isPending, isError, isFetching } = query;

  const lastPage = Math.max(1, data?.meta.total_pages ?? 1);
  if (data && !isFetching && page > lastPage) {
    setPage(lastPage);
  }

  return (
    <section className="space-y-4" aria-labelledby="clinic-services-heading">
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
            className="mt-4 min-h-11 rounded-xl hover:bg-(--pet-hover)"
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
          <ul
            aria-label={t("listLabel")}
            className="divide-y rounded-2xl border bg-card text-card-foreground"
          >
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
    <div
      role="status"
      aria-busy="true"
      className="overflow-hidden rounded-2xl border bg-card"
    >
      <span className="sr-only">{label}</span>
      {Array.from({ length: 3 }, (_, index) => (
        <div
          key={index}
          aria-hidden
          className="space-y-3 border-b px-4 py-5 last:border-b-0 sm:px-6"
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
    <li className="space-y-3 px-4 py-5 [overflow-wrap:anywhere] sm:px-6">
      <h3 className="text-lg leading-[26px] font-semibold">{service.name}</h3>
      {service.description ? (
        <p className="text-sm leading-[21px] whitespace-pre-wrap text-muted-foreground">
          {service.description}
        </p>
      ) : null}
      {symptoms ? (
        <div className="space-y-1">
          <p className="text-sm leading-[21px] text-muted-foreground">
            {t("symptomsLabel")}
          </p>
          <p className="text-sm leading-[21px] font-medium whitespace-pre-wrap">
            {symptoms}
          </p>
        </div>
      ) : null}
      <dl className="grid gap-3 sm:grid-cols-2">
        <div>
          <dt className="text-sm leading-[21px] text-muted-foreground">
            {t("price")}
          </dt>
          <dd className="font-medium tabular-nums">
            {formatClinicServicePrice(service.price, locale)}
          </dd>
        </div>
        <div>
          <dt className="text-sm leading-[21px] text-muted-foreground">
            {t("duration")}
          </dt>
          <dd className="font-medium tabular-nums">
            {t("minutes", { count: service.duration_minutes })}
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
      className="flex flex-wrap items-center justify-center gap-3"
    >
      <Button
        variant="outline"
        className="size-11 rounded-xl bg-card"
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
        className="size-11 rounded-xl bg-card"
        aria-label={t("next")}
        disabled={busy || page >= pages}
        onClick={() => onChange(page + 1)}
      >
        <ChevronRight aria-hidden />
      </Button>
    </nav>
  );
}
