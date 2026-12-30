"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { ApiError } from "@/lib/errors";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { EditClinicServiceForm } from "./EditClinicServiceForm";
import { useClinicServiceDetails } from "../hooks/use-clinic-services";
import { formatClinicServicePrice } from "../utils/format-clinic-service-price";
import { clinicServicesPath } from "../utils/clinic-service-routes";

type ClinicServiceDetailProps = {
  clinicId: string;
  serviceId: string;
  routeBase?: string;
};

function formatDate(value: string, locale: string) {
  return new Intl.DateTimeFormat(locale === "vi" ? "vi-VN" : "en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export function ClinicServiceDetail({
  clinicId,
  serviceId,
  routeBase,
}: ClinicServiceDetailProps) {
  const t = useTranslations("clinicServices");
  const locale = useLocale();
  const backHref = clinicServicesPath(routeBase, clinicId);
  const { data, error, isError, isPending, refetch } =
    useClinicServiceDetails(clinicId, serviceId);

  if (!clinicId.trim() || !serviceId.trim()) {
    return (
      <div className="space-y-4">
        <div role="alert" className="text-sm text-muted-foreground">
          {t("invalidServiceRequest")}
        </div>
        <BackLink href={backHref} label={t("backToServices")} />
      </div>
    );
  }

  if (isPending) {
    return (
      <div
        role="status"
        aria-label={t("detailLoading")}
        aria-busy="true"
        className="space-y-6 rounded-2xl border border-border bg-card p-6 text-card-foreground md:p-8"
      >
        <Skeleton className="h-8 w-2/3" />
        <Skeleton className="h-24 w-full" />
        <div className="grid gap-4 sm:grid-cols-2">
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
        </div>
      </div>
    );
  }

  if (isError) {
    const unavailable =
      error instanceof ApiError &&
      (error.statusCode === 403 || error.statusCode === 404);
    const message = unavailable
      ? t("serviceUnavailable")
      : error instanceof ApiError && error.statusCode === 400
        ? t("invalidServiceRequest")
        : t("detailLoadError");

    return (
      <div
        role="alert"
        className="space-y-5 rounded-2xl border border-border bg-card p-6 text-card-foreground md:p-8"
      >
        <p className="text-sm leading-6 text-muted-foreground">{message}</p>
        <div className="flex flex-wrap gap-3">
          {!unavailable ? (
            <Button
              type="button"
              variant="outline"
              className="border-input text-foreground hover:bg-secondary hover:text-secondary-foreground"
              onClick={() => void refetch()}
            >
              {t("retry")}
            </Button>
          ) : null}
          <BackLink href={backHref} label={t("backToServices")} />
        </div>
      </div>
    );
  }

  if (!data) {
    return null;
  }

  const symptoms = data.symptoms?.trim() ?? "";

  return (
    <article     className="space-y-8 rounded-2xl border border-border bg-card p-6 text-card-foreground md:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <h2 className="text-2xl font-bold leading-9 text-foreground md:text-[32px]">
          {data.name}
        </h2>
        <div className="flex flex-wrap items-center gap-3">
          <span
            className={
              data.is_active
                ? "inline-flex items-center gap-2 whitespace-nowrap rounded-full bg-emerald-100 px-3 py-1 text-sm font-medium text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                : "inline-flex items-center gap-2 whitespace-nowrap rounded-full bg-muted px-3 py-1 text-sm font-medium text-muted-foreground"
            }
          >
            <span
              aria-hidden="true"
              className={
                data.is_active
                  ? "h-2 w-2 rounded-full bg-emerald-700 dark:bg-emerald-300"
                  : "h-2 w-2 rounded-full bg-muted-foreground"
              }
            />
            {data.is_active ? t("active") : t("inactive")}
          </span>
          <EditClinicServiceForm clinicId={clinicId} service={data} />
        </div>
      </div>

      <section aria-labelledby="service-description-heading" className="space-y-2">
        <h3
          id="service-description-heading"
          className="text-sm font-medium text-muted-foreground"
        >
          {t("description")}
        </h3>
        <p className="whitespace-pre-wrap break-words text-base leading-7 text-foreground">
          {data.description ?? t("descriptionUnavailable")}
        </p>
      </section>

      <section aria-labelledby="service-symptoms-heading" className="space-y-2">
        <h3
          id="service-symptoms-heading"
          className="text-sm font-medium text-muted-foreground"
        >
          {t("symptoms")}
        </h3>
        <p className="whitespace-pre-wrap break-words text-base leading-7 text-foreground">
          {symptoms || t("symptomsUnavailable")}
        </p>
      </section>

      <dl className="grid gap-4 sm:grid-cols-2">
        <DetailItem label={t("price")}>
          {formatClinicServicePrice(data.price, locale)}
        </DetailItem>
        <DetailItem label={t("duration")}>
          {t("minutes", { count: data.duration_minutes })}
        </DetailItem>
        <DetailItem label={t("createdAt")}>
          {formatDate(data.created_at, locale)}
        </DetailItem>
        <DetailItem label={t("updatedAt")}>
          {formatDate(data.updated_at, locale)}
        </DetailItem>
      </dl>

      <div className="border-t border-border pt-5">
        <BackLink href={backHref} label={t("backToServices")} />
      </div>
    </article>
  );
}

function DetailItem({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-1 rounded-xl bg-muted p-4">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="break-words font-medium text-foreground">{children}</dd>
    </div>
  );
}

function BackLink({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-input bg-card px-4 text-sm font-medium text-card-foreground transition-colors hover:bg-secondary hover:text-secondary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      <ArrowLeft aria-hidden="true" className="h-4 w-4" />
      {label}
    </Link>
  );
}
