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
    PUBLIC_CLINIC_SERVICES_PAGE_SIZE,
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
    <div
      role="status"
      aria-busy="true"
      className="mt-4 border-y"
    >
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

  return (
    <li className="group relative flex items-center gap-3 py-4 transition-colors hover:bg-secondary/50 sm:gap-4">
      <div className="flex min-w-0 flex-1 flex-col gap-3 sm:flex-row sm:items-center sm:gap-6">
        <div className="min-w-0 flex-1">
          <h3 className="leading-6 font-semibold">
            {/* The link covers the whole row. */}
            <Link
              href={`/clinics/${encodeURIComponent(service.clinic_id)}/services/${encodeURIComponent(service.id)}`}
              className="group-hover:text-primary after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-ring"
            >
              {service.name}
            </Link>
          </h3>
          {service.description ? (
            <p className="mt-1 line-clamp-2 text-sm leading-[21px] text-muted-foreground">
              {service.description}
            </p>
          ) : null}
        </div>
        <dl className="flex shrink-0 items-center justify-between gap-4 sm:flex-col-reverse sm:items-end sm:gap-1">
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
      </div>
      <ChevronRight
        aria-hidden
        className="size-5 shrink-0 text-muted-foreground"
      />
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
