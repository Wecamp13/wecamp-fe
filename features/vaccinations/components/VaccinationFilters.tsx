import { zodResolver } from "@hookform/resolvers/zod";
import { Search, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { Controller, useForm, useWatch } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { DatePickerField } from "@/components/ui/date-picker";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import {
  sortFields,
  sortOrders,
  sources,
} from "../constants/vaccination.constants";
import type { VaccinationListState } from "../hooks/use-vaccination-list-state";
import { defaults, filterSchema } from "../schemas/vaccination-filter.schema";
import type { Filters } from "../types/vaccination.types";

function DateFilter({
  id,
  label,
  value,
  change,
}: {
  id: string;
  label: string;
  value: string;
  change: (value: string) => void;
}) {
  const t = useTranslations("vaccinations");

  return (
    <DatePickerField
      id={id}
      label={label}
      value={value}
      onChange={change}
      placeholder={t("chooseDate")}
      clearable
      clearLabel={t("clearDate")}
    />
  );
}

const options = {
  source: ["", ...sources],
  sort_by: sortFields,
  sort_order: sortOrders,
} as const;

export function VaccinationFilters({ list }: { list: VaccinationListState }) {
  const t = useTranslations("vaccinations");

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors },
  } = useForm<Filters>({
    resolver: zodResolver(filterSchema),
    defaultValues: list.filters,
  });

  // Watch current form values to detect changes against applied filters.
  const currentValues = useWatch({ control });

  const hasFormFilters =
    Boolean(currentValues.search) ||
    Boolean(currentValues.from_date) ||
    Boolean(currentValues.to_date) ||
    Boolean(currentValues.source) ||
    currentValues.sort_by !== defaults.sort_by ||
    currentValues.sort_order !== defaults.sort_order;

  const hasContextFilters = Boolean(list.state.pet_id || list.state.clinic_id);

  const canClear = hasFormFilters || hasContextFilters;

  return (
    <form
      role="search"
      onSubmit={handleSubmit(list.apply)}
      className="space-y-4 rounded-lg border bg-card p-4 text-sm"
    >
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <label className="grid min-w-0 gap-1.5">
          <span className="font-medium">{t("search")}</span>

          <Input
            type="search"
            className="h-10 rounded-lg"
            maxLength={100}
            placeholder="Milo"
            {...register("search")}
          />

          {errors.search && (
            <span role="alert" className="text-xs font-normal text-destructive">
              {t("tooLong")}
            </span>
          )}
        </label>

        {(["from_date", "to_date"] as const).map((name) => (
          <Controller
            key={name}
            name={name}
            control={control}
            render={({ field }) => (
              <DateFilter
                id={name}
                label={t(name)}
                value={field.value}
                change={field.onChange}
              />
            )}
          />
        ))}

        {(["source", "sort_by", "sort_order"] as const).map((name) => (
          <div key={name} className="grid min-w-0 gap-1.5">
            <span className="font-medium">{t(name)}</span>

            <Controller
              name={name}
              control={control}
              render={({ field }) => (
                <Select
                  value={field.value}
                  onValueChange={(value) => field.onChange(value ?? "")}
                >
                  <SelectTrigger
                    ref={field.ref}
                    aria-label={t(name)}
                    className="h-10 w-full rounded-lg"
                  >
                    <SelectValue>{t(field.value || "all")}</SelectValue>
                  </SelectTrigger>

                  <SelectContent>
                    {options[name].map((value) => (
                      <SelectItem key={value} value={value}>
                        {t(value || "all")}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </div>
        ))}
      </div>

      {errors.to_date && (
        <p role="alert" className="text-xs font-normal text-destructive">
          {t("invalidRange")}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-end gap-3">
        {(["pet_id", "clinic_id"] as const).map((field) => {
          if (!list.state[field]) return null;

          const name = field === "pet_id" ? list.petName : list.clinicName;

          return (
            <Button
              key={field}
              type="button"
              variant="secondary"
              className="h-auto min-h-10 max-w-full rounded-lg whitespace-normal"
              onClick={() => list.filterBy(field)}
            >
              <span className="sr-only">{t("remove")}</span>

              <span className="wrap-anywhere">
                {t(field === "pet_id" ? "pet" : "clinic")}
                {name && ` · ${name}`}
              </span>

              <X aria-hidden className="size-4 shrink-0" />
            </Button>
          );
        })}

        <Button
          type="submit"
          className="h-10 rounded-md bg-primary px-5 text-primary-foreground"
        >
          <Search aria-hidden className="mr-2 size-4" />
          {t("apply")}
        </Button>

        <Button
          type="button"
          variant="outline"
          onClick={() => {
            reset({ ...defaults, search: "" });
            list.clear();
          }}
          disabled={!canClear}
          className="h-10 rounded-md border-border/60 px-4 text-primary hover:bg-secondary hover:text-primary disabled:opacity-40 dark:border-border dark:text-secondary-foreground dark:hover:bg-primary/20"
        >
          <X aria-hidden className="mr-2 size-4" />
          {t("reset")}
        </Button>
      </div>
    </form>
  );
}
