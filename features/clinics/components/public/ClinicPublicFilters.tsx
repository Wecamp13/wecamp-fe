"use client";

import { useTranslations } from "next-intl";
import type { FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface ClinicPublicFiltersProps {
  values: {
    serviceName: string;
    minPrice: string;
    maxPrice: string;
  };
  onChange: (next: {
    serviceName: string;
    minPrice: string;
    maxPrice: string;
  }) => void;
  onApply: (event?: FormEvent<HTMLFormElement>) => void;
  onClear: () => void;
  error: string | null;
}

export function ClinicPublicFilters({
  values,
  onChange,
  onApply,
  onClear,
  error,
}: ClinicPublicFiltersProps) {
  const t = useTranslations("clinics.public");

  return (
    <form
      role="search"
      onSubmit={onApply}
      className="space-y-4 rounded-lg border border-border/30 bg-card p-4 shadow-sm dark:border-border dark:bg-card"
    >
      <div className="flex items-center gap-2 border-b border-outline/40 pb-4">
        <h3 className="text-sm font-semibold">{t("filters.title")}</h3>
      </div>

      <div className="space-y-2">
        <label className="grid min-w-0 gap-1.5 text-sm font-medium">
          {t("filters.serviceName")}
          <Input
            type="search"
            value={values.serviceName}
            placeholder={t("filters.serviceNamePlaceholder")}
            className="h-11 w-full min-w-0 border-border/40 font-normal focus:ring-primary/30 dark:border-border"
            onChange={(event) =>
              onChange({
                serviceName: event.target.value,
                minPrice: values.minPrice,
                maxPrice: values.maxPrice,
              })
            }
          />
        </label>
      </div>

      <div className="space-y-2">
        <span className="block text-sm font-medium">{t("filters.price")}</span>

        <div className="grid gap-2 sm:grid-cols-2">
          <Input
            type="number"
            inputMode="decimal"
            min="0"
            value={values.minPrice}
            placeholder={t("filters.minPrice")}
            className="h-11 w-full min-w-0 border-border/40 font-normal focus:ring-primary/30 dark:border-border"
            onChange={(event) =>
              onChange({
                serviceName: values.serviceName,
                minPrice: event.target.value,
                maxPrice: values.maxPrice,
              })
            }
          />

          <Input
            type="number"
            inputMode="decimal"
            min="0"
            value={values.maxPrice}
            placeholder={t("filters.maxPrice")}
            className="h-11 w-full min-w-0 border-border/40 font-normal focus:ring-primary/30 dark:border-border"
            onChange={(event) =>
              onChange({
                serviceName: values.serviceName,
                minPrice: values.minPrice,
                maxPrice: event.target.value,
              })
            }
          />
        </div>

        <p className="mt-1 text-[10px] text-muted-foreground">
          {t("filters.hint")}
        </p>
      </div>

      {error && (
        <p role="alert" className="mt-2 text-sm text-destructive">
          {error}
        </p>
      )}

      <div className="border-t border-outline/40 pt-4">
        <Button type="submit" className="min-h-10 w-full rounded-lg">
          {t("filters.apply")}
        </Button>

        <Button
          type="button"
          variant="outline"
          className="mt-3 min-h-10 w-full rounded-lg text-xs sm:text-sm"
          onClick={onClear}
        >
          {t("filters.clear")}
        </Button>
      </div>
    </form>
  );
}
