import { RotateCcw, Search } from "lucide-react";
import { useTranslations } from "next-intl";
import type { FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { ClinicSortBy, ClinicSortOrder } from "../../types/clinic.types";

const control =
  "h-11 w-full rounded-lg border border-border/50 bg-background px-3 text-sm font-normal focus-visible:outline-2 focus-visible:outline-[#853653] dark:border-border";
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

  return (
    <form
      role="search"
      onSubmit={onSubmit}
      className="space-y-4 rounded-lg border border-border/30 bg-card p-4 shadow-sm dark:border-border dark:bg-card"
    >
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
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
        <label className={label}>
          {t("sort")}
          <select
            className={control}
            value={values.sort_by}
            onChange={(event) =>
              onChange({
                ...values,
                sort_by: event.target.value as ClinicSortBy,
              })
            }
          >
            <option value="created_at">{t("created")}</option>
            <option value="name">{t("name")}</option>
            <option value="city">{t("city")}</option>
          </select>
        </label>
        <label className={label}>
          {t("order")}
          <select
            className={control}
            value={values.sort_order}
            onChange={(event) =>
              onChange({
                ...values,
                sort_order: event.target.value as ClinicSortOrder,
              })
            }
          >
            <option value="DESC">{t("desc")}</option>
            <option value="ASC">{t("asc")}</option>
          </select>
        </label>
      </div>
      <div className="flex flex-wrap gap-3">
        <Button type="submit" className="h-11 bg-primary text-primary-foreground">
          <Search aria-hidden />
          {t("search")}
        </Button>
        <Button type="button" variant="outline" className="h-11" onClick={onClear}>
          <RotateCcw aria-hidden />
          {t("clear")}
        </Button>
      </div>
    </form>
  );
}
