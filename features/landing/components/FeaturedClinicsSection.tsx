"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { ArrowRight, MapPin, Stethoscope } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useClinicPublicList } from "@/features/clinics/hooks/use-clinic-public-list";

export function FeaturedClinicsSection() {
  const t = useTranslations("index");
  const { data, isPending, isError, refetch } = useClinicPublicList({
    page: 1,
    limit: 6,
    sort_by: "name",
    sort_order: "ASC",
  });

  const clinics = data?.items ?? [];

  return (
    <section className="py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="mb-3 text-sm font-semibold uppercase tracking-wider text-primary">
              {t("featuredClinics.badge")}
            </p>

            <h2 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              {t("featuredClinics.heading")}
            </h2>

            <p className="mt-3 max-w-2xl text-muted-foreground">
              {t("featuredClinics.description")}
            </p>
          </div>

          <Link
            href="/clinics"
            className="inline-flex w-fit items-center gap-2 text-sm font-semibold text-primary transition-colors hover:text-primary/80"
          >
            {t("featuredClinics.viewAll")}
            <ArrowRight className="size-4" />
          </Link>
        </div>

        {isPending ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <div
                key={index}
                className="overflow-hidden rounded-2xl border bg-card"
              >
                <Skeleton className="h-52 w-full" />
                <div className="p-5">
                  <Skeleton className="h-6 w-2/3" />
                  <Skeleton className="mt-2 h-4 w-full" />
                  <Skeleton className="mt-1 h-4 w-4/5" />
                  <Skeleton className="mt-4 h-4 w-full" />
                  <Skeleton className="mt-5 h-4 w-1/3" />
                </div>
              </div>
            ))}
          </div>
        ) : isError ? (
          <div className="rounded-2xl border bg-card p-8 text-center">
            <p role="alert" className="text-muted-foreground">
              {t("featuredClinics.loadError")}
            </p>
            <Button
              className="mt-4"
              onClick={() => void refetch()}
            >
              {t("featuredClinics.retry")}
            </Button>
          </div>
        ) : clinics.length === 0 ? (
          <div className="rounded-2xl border bg-card p-8 text-center">
            <p role="status" className="text-muted-foreground">
              {t("featuredClinics.empty")}
            </p>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {clinics.slice(0, 6).map((clinic) => (
              <Link
                key={clinic.id}
                href={`/clinics/${clinic.id}`}
                className="group overflow-hidden rounded-2xl border bg-card transition-all duration-300 hover:-translate-y-1 hover:shadow-lg"
              >
                <div className="relative h-52 overflow-hidden bg-muted">
                  {clinic.logo_url ? (
                    <div
                      role="img"
                      aria-label={clinic.name}
                      className="h-full w-full bg-cover bg-center transition-transform duration-500 group-hover:scale-105"
                      style={{
                        backgroundImage: `url("${clinic.logo_url}")`,
                      }}
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center">
                      <Stethoscope className="size-12 text-muted-foreground/40" />
                    </div>
                  )}

                  <div className="absolute left-4 top-4 rounded-full bg-background/90 px-3 py-1 text-xs font-semibold text-primary backdrop-blur">
                    {t("featuredClinics.verified")}
                  </div>
                </div>

                <div className="p-5">
                  <h3 className="line-clamp-1 text-lg font-bold text-foreground transition-colors group-hover:text-primary">
                    {clinic.name}
                  </h3>

                  {clinic.description && (
                    <p className="mt-2 line-clamp-2 min-h-10 text-sm leading-6 text-muted-foreground">
                      {clinic.description}
                    </p>
                  )}

                  <div className="mt-4 space-y-2">
                    {clinic.address && (
                      <div className="flex items-start gap-2 text-sm text-muted-foreground">
                        <MapPin className="mt-0.5 size-4 shrink-0 text-primary" />
                        <span className="line-clamp-1">
                          {clinic.address}
                          {clinic.city ? `, ${clinic.city}` : ""}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t pt-4">
                    <span className="text-sm font-semibold text-primary">
                      {t("featuredClinics.viewDetails")}
                    </span>

                    <ArrowRight className="size-4 text-primary transition-transform group-hover:translate-x-1" />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
