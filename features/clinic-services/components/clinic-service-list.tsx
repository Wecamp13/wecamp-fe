"use client";

import { useLocale, useTranslations } from "next-intl";
import { ApiError } from "@/lib/errors";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useClinicServices } from "../hooks/use-clinic-services";

function formatPrice(price: number, locale: string) {
  return new Intl.NumberFormat(locale === "vi" ? "vi-VN" : "en-US", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(price);
}

export function ClinicServiceList({ clinicId }: { clinicId: string }) {
  const t = useTranslations("clinicServices");
  const locale = useLocale();
  const { data, error, isError, isPending, refetch } =
    useClinicServices(clinicId);

  if (!clinicId.trim()) {
    return (
      <div role="alert" className="rounded-lg border border-destructive/30 p-4">
        {t("invalidClinic")}
      </div>
    );
  }

  if (isPending) {
    return (
      <div
        role="status"
        aria-label={t("loading")}
        aria-busy="true"
        className="grid gap-4 md:grid-cols-2 xl:grid-cols-3"
      >
        {Array.from({ length: 3 }, (_, index) => (
          <Card key={index}>
            <CardHeader className="gap-3">
              <Skeleton className="h-5 w-2/3" />
              <Skeleton className="h-4 w-full" />
            </CardHeader>
            <CardContent className="space-y-3">
              <Skeleton className="h-4 w-1/2" />
              <Skeleton className="h-4 w-1/3" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (isError) {
    const invalidClinic =
      error instanceof ApiError &&
      (error.statusCode === 400 || error.statusCode === 404);

    return (
      <div
        role="alert"
        className="flex flex-col items-start gap-3 rounded-lg border border-destructive/30 p-4"
      >
        <p>{invalidClinic ? t("invalidClinic") : t("loadError")}</p>
        <Button type="button" variant="outline" onClick={() => void refetch()}>
          {t("retry")}
        </Button>
      </div>
    );
  }

  if (!data?.length) {
    return (
      <p className="rounded-lg border border-dashed p-6 text-center text-muted-foreground">
        {t("empty")}
      </p>
    );
  }

  return (
    <ul
      aria-label={t("listLabel")}
      className="grid list-none gap-4 p-0 md:grid-cols-2 xl:grid-cols-3"
    >
      {data.map((service) => (
        <li key={service.id}>
          <Card className="h-full">
            <CardHeader>
              <CardTitle>{service.name}</CardTitle>
              {service.description ? (
                <CardDescription>{service.description}</CardDescription>
              ) : null}
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="flex items-center justify-between gap-4">
                <span className="text-muted-foreground">{t("price")}</span>
                <span className="font-semibold">
                  {formatPrice(service.price, locale)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span className="text-muted-foreground">{t("duration")}</span>
                <span>{t("minutes", { count: service.duration_minutes })}</span>
              </div>
            </CardContent>
          </Card>
        </li>
      ))}
    </ul>
  );
}
