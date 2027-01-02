"use client";

import { MapPin, Search } from "lucide-react";
import { useTranslations } from "next-intl";
import type { FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface ClinicPublicSearchProps {
  values: { clinicName: string; city: string };
  onChange: (next: { clinicName: string; city: string }) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}

export function ClinicPublicSearch({
  values,
  onChange,
  onSubmit,
}: ClinicPublicSearchProps) {
  const t = useTranslations("clinics.search");

  return (
    <form
      role="search"
      onSubmit={onSubmit}
      className="grid gap-2 rounded-xl border-2 border-primary bg-card p-2 shadow-lg sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]"
    >
      <div className="relative min-w-0">
        <label htmlFor="clinic-public-name" className="sr-only">
          {t("name")}
        </label>

        <Search
          aria-hidden
          className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-muted-foreground"
        />

        <Input
          id="clinic-public-name"
          type="search"
          value={values.clinicName}
          placeholder={t("namePlaceholder")}
          className="h-12 rounded-lg border-input pl-10 text-sm font-normal focus:ring-primary/30 dark:border-border"
          onChange={(event) =>
            onChange({
              clinicName: event.target.value,
              city: values.city,
            })
          }
        />
      </div>

      <div className="relative min-w-0">
        <label htmlFor="clinic-public-city" className="sr-only">
          {t("city")}
        </label>

        <MapPin
          aria-hidden
          className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-muted-foreground"
        />

        <Input
          id="clinic-public-city"
          type="search"
          value={values.city}
          placeholder={t("cityPlaceholder")}
          className="h-12 rounded-lg border-input pl-10 text-sm font-normal focus:ring-primary/30 dark:border-border"
          onChange={(event) =>
            onChange({
              clinicName: values.clinicName,
              city: event.target.value,
            })
          }
        />
      </div>

      <Button type="submit" className="h-12 rounded-lg px-7 font-semibold">
        <Search className="size-4" />
        {t("submit")}
      </Button>
    </form>
  );
}
