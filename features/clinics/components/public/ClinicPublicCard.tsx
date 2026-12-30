"use client";

import Image from "next/image";
import Link from "next/link";
import { useTranslations } from "next-intl";

import { ClinicLogo } from "@/features/clinics/components/ClinicLogo";
import type { ClinicListItem } from "@/features/clinics/types/clinic-public.types";
import { formatClinicServicePrice } from "@/features/clinic-services/utils/format-clinic-service-price";

interface ClinicPublicCardProps {
  clinic: ClinicListItem;
  locale: string;
}

function startingPrice(clinic: ClinicListItem): number | null {
  const prices = clinic.services
    .map((service) => Number(service.price))
    .filter((price) => Number.isFinite(price));

  if (prices.length === 0) return null;

  return Math.min(...prices);
}

export function ClinicPublicCard({ clinic, locale }: ClinicPublicCardProps) {
  const t = useTranslations("clinics.public");
  const price = startingPrice(clinic);
  const more = clinic.services.length - 3;

  console.log("clinic logo", clinic.logo_url);

  return (
    <article className="flex flex-col gap-4 p-3 sm:grid sm:grid-cols-[180px_minmax(0,1fr)] sm:items-stretch sm:gap-5 sm:p-4 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-6 lg:p-5">
      {/* Clinic image */}
      {/* Clinic image */}
      <Link
        href={`/clinics/${encodeURIComponent(clinic.id)}`}
        aria-label={t("list.viewNamed", { name: clinic.name })}
        className="group relative block aspect-[16/9] w-full overflow-hidden rounded-lg border border-outline/50 bg-secondary/40 sm:aspect-auto sm:min-h-[200px]"
      >
        {clinic.logo_url ? (
          <Image
            src={clinic.logo_url}
            alt={`${clinic.name} clinic`}
            fill
            sizes="(max-width: 639px) 100vw, (max-width: 1023px) 180px, 240px"
            className="object-cover transition-transform duration-300 group-hover:scale-105"
            unoptimized
          />
        ) : (
          <div className="flex h-full min-h-full items-center justify-center p-4">
            <ClinicLogo
              clinic={{
                name: clinic.name,
                logo_url: null,
              }}
              size="lg"
            />
          </div>
        )}
      </Link>

      {/* Clinic information */}
      <div className="flex min-w-0 flex-col">
        <h3 className="line-clamp-2 text-base font-semibold leading-6 sm:text-lg">
          <Link
            href={`/clinics/${encodeURIComponent(clinic.id)}`}
            className="transition-colors hover:text-primary"
          >
            {clinic.name}
          </Link>
        </h3>

        <p className="mt-1.5 line-clamp-2 text-sm leading-[21px] text-muted-foreground">
          {clinic.address}, {clinic.city}
        </p>

        {clinic.description && (
          <p className="mt-3 line-clamp-2 text-sm leading-[21px] text-muted-foreground">
            {clinic.description}
          </p>
        )}

        {/* Services and starting price */}
        <div className="mt-4 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between lg:gap-6">
          <div className="min-w-0 flex-1 space-y-2">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              {t("list.services")}
            </span>

            <div className="flex flex-wrap gap-2">
              {clinic.services.slice(0, 3).map((service) => (
                <span
                  key={service.id}
                  className="inline-flex max-w-full items-center truncate rounded border border-outline/50 bg-secondary/40 px-2.5 py-1 text-xs text-secondary-foreground"
                  title={service.name}
                >
                  {service.name}
                </span>
              ))}

              {more > 0 && (
                <span className="inline-flex shrink-0 items-center rounded border border-outline/50 bg-secondary/40 px-2.5 py-1 text-xs text-secondary-foreground">
                  {t("list.more", { count: more })}
                </span>
              )}
            </div>
          </div>

          {price !== null && (
            <div className="space-y-1 lg:shrink-0 lg:text-right">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                {t("list.startingFrom")}
              </span>

              <p className="text-lg font-bold leading-7 text-primary tabular-nums">
                {formatClinicServicePrice(price, locale)}
              </p>
            </div>
          )}
        </div>

        {/* View clinic button */}
        <div className="mt-5 flex justify-end pt-2 sm:mt-auto">
          <Link
            href={`/clinics/${encodeURIComponent(clinic.id)}`}
            aria-label={t("list.viewNamed", { name: clinic.name })}
            className="inline-flex min-h-10 items-center justify-center rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
          >
            {t("list.view")}
          </Link>
        </div>
      </div>
    </article>
  );
}
