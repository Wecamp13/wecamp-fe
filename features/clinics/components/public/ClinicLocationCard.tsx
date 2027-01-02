"use client";

import dynamic from "next/dynamic";
import { MapPin } from "lucide-react";
import { useTranslations } from "next-intl";

import { Skeleton } from "@/components/ui/skeleton";

import { CARTO_TILE_URL } from "../../constants/clinic-map";
import type { Clinic } from "../../types/clinic.types";
import { formatClinicLocation } from "../../utils/format-clinic-location";

const ClinicLocationMap = dynamic(() => import("./ClinicLocationMap"), {
  ssr: false,
  loading: () => (
    <Skeleton className="h-60 w-full rounded-none motion-reduce:animate-none" />
  ),
});

export function ClinicLocationCard({ clinic }: { clinic: Clinic }) {
  const t = useTranslations("clinics.details");
  const { latitude, longitude } = clinic;
  const location = formatClinicLocation(clinic);

  return (
    <section
      aria-labelledby="clinic-location-heading"
      className="overflow-hidden rounded-lg border bg-card shadow-sm"
    >
      {CARTO_TILE_URL && latitude !== null && longitude !== null ? (
        <ClinicLocationMap
          latitude={latitude}
          longitude={longitude}
          label={t("mapLabel", { name: clinic.name })}
          zoomInLabel={t("zoomIn")}
          zoomOutLabel={t("zoomOut")}
        />
      ) : (
        <div className="flex min-h-32 flex-col items-center justify-center gap-2 bg-secondary/40 p-4 text-center text-sm text-muted-foreground">
          <MapPin aria-hidden className="size-6" />
          <p>{t("mapUnavailable")}</p>
        </div>
      )}
      <div className="space-y-1 px-5 py-4 [overflow-wrap:anywhere]">
        <h2 id="clinic-location-heading" className="font-semibold">
          {t("location")}
        </h2>
        {location && (
          <p className="text-sm leading-[21px] text-muted-foreground">
            {location}
          </p>
        )}
      </div>
    </section>
  );
}
