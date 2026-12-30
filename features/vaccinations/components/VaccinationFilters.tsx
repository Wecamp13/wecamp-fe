import { zodResolver } from "@hookform/resolvers/zod";
import { format, parseISO } from "date-fns";
import { enUS, vi } from "date-fns/locale";
import { CalendarDays, Search, X } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/calendar-popover";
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
  label,
  value,
  change,
}: {
  label: string;
  value: string;
  change: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const locale = useLocale() === "vi" ? vi : enUS;
  const t = useTranslations("vaccinations");

  const selected = value ? parseISO(value) : undefined;

  return (
    <div className="grid min-w-0 gap-1.5">
      <span className="text-sm font-medium">{label}</span>

      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          render={
            <Button
              type="button"
              variant="outline"
              className="h-10 w-full justify-start gap-2 rounded-lg px-3 font-normal"
            />
          }
        >
          <CalendarDays
            aria-hidden
            className="size-4 shrink-0 text-muted-foreground"
          />

          <span className="truncate">
            {selected ? format(selected, "P", { locale }) : t("chooseDate")}
          </span>
        </PopoverTrigger>

        <PopoverContent className="w-auto rounded-lg p-2" align="start">
          <Calendar
            mode="single"
            locale={locale}
            selected={selected}
            defaultMonth={selected}
            onSelect={(day) => {
              change(day ? format(day, "yyyy-MM-dd") : "");
              setOpen(false);
            }}
          />

          <Button
            type="button"
            variant="ghost"
            className="h-9 w-full rounded-md text-sm"
            onClick={() => {
              change("");
              setOpen(false);
            }}
          >
            {t("clearDate")}
          </Button>
        </PopoverContent>
      </Popover>
    </div>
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
