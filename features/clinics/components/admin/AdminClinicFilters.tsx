"use client";

import { Search, X } from "lucide-react";
import { useTranslations } from "next-intl";
import type { FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import type { ClinicSortBy, ClinicSortOrder } from "../../types/clinic.types";

const control =
  "h-11 w-full border-border/40 font-normal focus:ring-primary/30 dark:border-border";

const label = "grid min-w-0 gap-1.5 text-sm font-medium";

export type AdminClinicFiltersValue = {
  name: string;
  city: string;
  sort_by: ClinicSortBy;
  sort_order: ClinicSortOrder;
};

export function AdminClinicFilters({
  values,
  onChange,
  onSubmit,
  onClear,
}: {
  values: AdminClinicFiltersValue;
  onChange: (next: AdminClinicFiltersValue) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onClear: () => void;
}) {
  const t = useTranslations("clinics.admin");

  const isClearDisabled =
    !values.name.trim() &&
    !values.city.trim() &&
    values.sort_by === "created_at" &&
    values.sort_order === "DESC";

  return (
    <form
      role="search"
      onSubmit={onSubmit}
      className="space-y-4 rounded-lg border border-border/30 bg-card p-4 shadow-sm dark:border-border dark:bg-card"
    >
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {/* Name */}
        <label className={label}>
          {t("name")}
          <Input
            type="search"
            value={values.name}
            placeholder={t("namePlaceholder")}
            className={control}
            onChange={(event) =>
              onChange({ ...values, name: event.target.value })
            }
          />
        </label>

        {/* City */}
        <label className={label}>
          {t("city")}
          <Input
            type="search"
            value={values.city}
            placeholder={t("cityPlaceholder")}
            className={control}
            onChange={(event) =>
              onChange({ ...values, city: event.target.value })
            }
          />
        </label>

        {/* Sort by */}
        <label className={label}>
          {t("sort")}
          <Select
            value={values.sort_by}
            onValueChange={(value) =>
              onChange({
                ...values,
                sort_by: value as ClinicSortBy,
              })
            }
          >
            <SelectTrigger className={control}>
              <SelectValue>
                {values.sort_by === "name"
                  ? t("name")
                  : values.sort_by === "city"
                  ? t("city")
                  : t("created")}
              </SelectValue>
            </SelectTrigger>

            <SelectContent>
              <SelectItem value="created_at">{t("created")}</SelectItem>
              <SelectItem value="name">{t("name")}</SelectItem>
              <SelectItem value="city">{t("city")}</SelectItem>
            </SelectContent>
          </Select>
        </label>

        {/* Sort order */}
        <label className={label}>
          {t("order")}
          <Select
            value={values.sort_order}
            onValueChange={(value) =>
              onChange({
                ...values,
                sort_order: value as ClinicSortOrder,
              })
            }
          >
            <SelectTrigger className={control}>
              <SelectValue>
                {values.sort_order === "ASC" ? t("asc") : t("desc")}
              </SelectValue>
            </SelectTrigger>

            <SelectContent>
              <SelectItem value="DESC">{t("desc")}</SelectItem>
              <SelectItem value="ASC">{t("asc")}</SelectItem>
            </SelectContent>
          </Select>
        </label>
      </div>

      {/* Search and actions */}
      <div className="flex flex-wrap justify-end gap-3">
        <Button
          type="submit"
          className="h-11 rounded-md bg-primary px-5 text-primary-foreground hover:bg-primary/90"
        >
          <Search className="mr-2 h-4 w-4" />
          {t("search")}
        </Button>

        {/* Clear */}
        <Button
          type="button"
          variant="outline"
          disabled={isClearDisabled}
          onClick={onClear}
          className="h-11 rounded-md border-border/60 px-4 text-primary hover:bg-secondary hover:text-primary disabled:pointer-events-none disabled:opacity-40 disabled:hover:bg-transparent dark:border-border dark:text-primary dark:hover:bg-primary/20 dark:disabled:hover:bg-transparent"
        >
          <X className="mr-2 h-4 w-4" />
          {t("clear")}
        </Button>
      </div>
    </form>
  );
}
