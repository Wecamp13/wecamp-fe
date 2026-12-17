"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { ApiError } from "@/lib/errors";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { EditClinicServiceForm } from "./edit-clinic-service-form";
import { useClinicServiceDetails } from "../hooks/use-clinic-services";
import { formatClinicServicePrice } from "../utils/format-clinic-service-price";

type ClinicServiceDetailProps = {
  clinicId: string;
  serviceId: string;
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
}: ClinicServiceDetailProps) {
  const t = useTranslations("clinicServices");
  const locale = useLocale();
  const backHref = `/clinics/${encodeURIComponent(clinicId)}`;
  const { data, error, isError, isPending, refetch } =
    useClinicServiceDetails(clinicId, serviceId);

  if (!clinicId.trim() || !serviceId.trim()) {
    return (
      <div className="space-y-4">
        <div role="alert" className="text-sm text-[#665B66]">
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
        className="space-y-6 rounded-2xl border border-[#E8DEE4] bg-white p-6 md:p-8"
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
        className="space-y-5 rounded-2xl border border-[#E8DEE4] bg-white p-6 md:p-8"
      >
        <p className="text-sm leading-6 text-[#665B66]">{message}</p>
        <div className="flex flex-wrap gap-3">
          {!unavailable ? (
            <Button
              type="button"
              variant="outline"
              className="border-[#8F7D88] text-[#291F2B] hover:bg-[#F7E6EB] hover:text-[#853653]"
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

  return (
    <article className="space-y-8 rounded-2xl border border-[#E8DEE4] bg-white p-6 md:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <h2 className="text-2xl font-bold leading-9 text-[#291F2B] md:text-[32px]">
          {data.name}
        </h2>
        <div className="flex flex-wrap items-center gap-3">
          <span
            className={
              data.is_active
                ? "inline-flex items-center gap-2 whitespace-nowrap rounded-full bg-[#E4F3EA] px-3 py-1 text-sm font-medium text-[#20543E]"
                : "inline-flex items-center gap-2 whitespace-nowrap rounded-full bg-[#F0EDF2] px-3 py-1 text-sm font-medium text-[#504858]"
            }
          >
            <span
              aria-hidden="true"
              className={
                data.is_active
                  ? "h-2 w-2 rounded-full bg-[#20543E]"
                  : "h-2 w-2 rounded-full bg-[#504858]"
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
          className="text-sm font-medium text-[#665B66]"
        >
          {t("description")}
        </h3>
        <p className="whitespace-pre-wrap break-words text-base leading-7 text-[#291F2B]">
          {data.description ?? t("descriptionUnavailable")}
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

      <div className="border-t border-[#E8DEE4] pt-5">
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
    <div className="space-y-1 rounded-xl bg-[#FBF8F5] p-4">
      <dt className="text-sm text-[#665B66]">{label}</dt>
      <dd className="break-words font-medium text-[#291F2B]">{children}</dd>
    </div>
  );
}

function BackLink({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      className="inline-flex h-10 items-center justify-center rounded-xl border border-[#8F7D88] bg-white px-4 text-sm font-medium text-[#291F2B] transition-colors hover:bg-[#F7E6EB] hover:text-[#853653] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#623E98]"
    >
      {label}
    </Link>
  );
}
