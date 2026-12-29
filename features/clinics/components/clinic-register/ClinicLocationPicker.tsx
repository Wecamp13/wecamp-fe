"use client";

import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { MapPin } from "lucide-react";
import type { FieldError } from "react-hook-form";

import { Label } from "@/components/ui/label";
import ErrorInput from "@/components/ErrorInput";

const ClientMapView = dynamic(
  () => import("./ClientMapView").then((mod) => mod.default),
  { ssr: false }
);

export interface ClinicLocationPickerLabels {
  label: string;
  description: string;
  clickToSelect: string;
  mapUnavailable: string;
  disabled: string;
  latitude: string;
  longitude: string;
}

interface ClinicLocationPickerProps {
  latitude: number | undefined;
  longitude: number | undefined;
  onChange: (
    latitude: number | undefined,
    longitude: number | undefined
  ) => void;
  disabled?: boolean;
  className?: string;
  labels?: ClinicLocationPickerLabels;
  required?: boolean;
  latitudeError?: FieldError | undefined;
  longitudeError?: FieldError | undefined;
}

function translateFieldError(
  error: FieldError | undefined,
  t: (key: string) => string
): FieldError | undefined {
  if (!error?.message) {
    return error;
  }

  return {
    ...error,
    message: t(`form.errors.${error.message}`),
  };
}

export default function ClinicLocationPicker({
  latitude,
  longitude,
  onChange,
  disabled = false,
  className,
  labels,
  required = false,
  latitudeError,
  longitudeError,
}: ClinicLocationPickerProps) {
  const t = useTranslations("clinicRegister");
  const resolvedLabels: ClinicLocationPickerLabels = labels ?? {
    label: t("form.fields.location.label"),
    description: t("form.fields.location.description"),
    clickToSelect: t("form.fields.location.click_to_select"),
    mapUnavailable: t("form.fields.location.map_unavailable"),
    disabled: t("form.fields.location.disabled"),
    latitude: t("form.fields.location.latitude"),
    longitude: t("form.fields.location.longitude"),
  };
  const hasLocation = latitude !== undefined && longitude !== undefined;

  return (
    <div className={["space-y-4", className].filter(Boolean).join(" ")}>
      <div className="flex items-center gap-2">
        <MapPin
          className="h-5 w-5 text-muted-foreground shrink-0"
          aria-hidden="true"
        />
        <Label className="text-sm font-semibold text-foreground">
          {resolvedLabels.label}
          {required && (
            <span className="ml-1 text-destructive" aria-hidden="true">
              *
            </span>
          )}
        </Label>
      </div>
      <p className="text-sm text-muted-foreground">
        {resolvedLabels.description}
      </p>
      <div className="relative isolate overflow-hidden rounded-lg border border-border bg-card">
        {disabled ? (
          <div className="h-[340px] flex items-center justify-center text-muted-foreground">
            {resolvedLabels.disabled}
          </div>
        ) : (
          <ClientMapView
            latitude={latitude}
            longitude={longitude}
            onChange={onChange}
            mapUnavailableMessage={resolvedLabels.mapUnavailable}
          />
        )}
      </div>
      {!hasLocation && !disabled && (
        <div className="flex items-center justify-center gap-2 pt-2 text-sm text-muted-foreground">
          <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
          <p>{resolvedLabels.clickToSelect}</p>
        </div>
      )}
      {hasLocation && !disabled && (
        <div className="space-y-1 pt-2">
          <p className="text-sm font-mono text-foreground">
            {resolvedLabels.latitude}: {latitude.toFixed(6)}
          </p>
          <p className="text-sm font-mono text-foreground">
            {resolvedLabels.longitude}: {longitude.toFixed(6)}
          </p>
        </div>
      )}
      <ErrorInput inputError={translateFieldError(latitudeError, t)} />
      <ErrorInput inputError={translateFieldError(longitudeError, t)} />{" "}
    </div>
  );
}
