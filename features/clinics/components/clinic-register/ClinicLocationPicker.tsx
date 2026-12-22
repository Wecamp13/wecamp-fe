"use client";

import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { MapPin } from "lucide-react";

import { Label } from "@/components/ui/label";

const ClientMapView = dynamic(
  () => import("./ClientMapView").then((mod) => mod.default),
  { ssr: false }
);

interface ClinicLocationPickerProps {
  latitude: number | undefined;
  longitude: number | undefined;
  onChange: (
    latitude: number | undefined,
    longitude: number | undefined
  ) => void;
  disabled?: boolean;
  className?: string;
}

export default function ClinicLocationPicker({
  latitude,
  longitude,
  onChange,
  disabled = false,
  className,
}: ClinicLocationPickerProps) {
  const t = useTranslations("clinicRegister");
  const hasLocation = latitude !== undefined && longitude !== undefined;

  return (
    <div className={["space-y-4", className].filter(Boolean).join(" ")}>
      <div className="flex items-center gap-2">
        <MapPin className="h-5 w-5 text-muted-foreground shrink-0" aria-hidden="true" />
        <Label className="text-sm font-semibold text-foreground">
          {t("form.fields.location.label")}
        </Label>
      </div>

      <p className="text-sm text-muted-foreground">
        {t("form.fields.location.description")}
      </p>

      <div className="relative overflow-hidden rounded-lg border border-border bg-card">
        {disabled ? (
          <div className="h-[340px] flex items-center justify-center text-muted-foreground">
            {t("form.fields.location.disabled")}
          </div>
        ) : (
          <ClientMapView
            latitude={latitude}
            longitude={longitude}
            onChange={onChange}
          />
        )}
      </div>

      {!hasLocation && !disabled && (
        <div className="flex items-center justify-center gap-2 pt-2 text-sm text-muted-foreground">
          <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
          <p>{t("form.fields.location.click_to_select")}</p>
        </div>
      )}

      {hasLocation && !disabled && (
        <div className="space-y-1 pt-2">
          <p className="text-sm font-mono text-foreground">
            {t("form.fields.location.latitude", { latitude })}: {latitude.toFixed(6)}
          </p>
          <p className="text-sm font-mono text-foreground">
            {t("form.fields.location.longitude", { longitude })}: {longitude.toFixed(6)}
          </p>
        </div>
      )}
    </div>
  );
}
