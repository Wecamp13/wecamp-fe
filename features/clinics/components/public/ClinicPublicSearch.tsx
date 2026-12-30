"use client";

import { Search } from "lucide-react";
import { useTranslations } from "next-intl";
import type { FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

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
      className="mt-8 grid gap-2 rounded-xl border bg-card p-4 sm:grid-cols-2 sm:p-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] lg:items-end"
    >
      <div className="space-y-2">
        <Label htmlFor="clinic-public-name">{t("name")}</Label>
        <div className="relative">
          <Search
            aria-hidden
            className="pointer-events-none absolute top-3 left-3 size-5 text-muted-foreground"
          />
          <Input
            id="clinic-public-name"
            type="search"
            value={values.clinicName}
            placeholder={t("namePlaceholder")}
            className="rounded-xl bg-card pl-10 text-base"
            onChange={(event) =>
              onChange({ clinicName: event.target.value, city: values.city })
            }
          />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="clinic-public-city">{t("city")}</Label>
        <Input
          id="clinic-public-city"
          type="search"
          value={values.city}
          placeholder={t("cityPlaceholder")}
          className="rounded-xl bg-card text-base"
          onChange={(event) =>
            onChange({ clinicName: values.clinicName, city: event.target.value })
          }
        />
      </div>
      <div className="flex flex-col sm:flex-row sm:items-end gap-2 sm:col-span-2 lg:col-span-1">
        <Button type="submit" className="min-h-11 rounded-xl px-5">
          {t("submit")}
        </Button>
      </div>
    </form>
  );
}
