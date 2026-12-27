import { zodResolver } from "@hookform/resolvers/zod";
import { format, parseISO } from "date-fns";
import { enUS, vi } from "date-fns/locale";
import { CalendarDays, RotateCcw, Search, X } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { sortFields, sortOrders, sources } from "../constants/vaccination.constants";
import type { VaccinationListState } from "../hooks/use-vaccination-list-state";
import { defaults, filterSchema } from "../schemas/vaccination-filter.schema";
import type { Filters } from "../types/vaccination.types";

function DateFilter({ label, value, change }: {
  label: string;
  value: string;
  change: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const locale = useLocale() === "vi" ? vi : enUS;
  const t = useTranslations("vaccinations");
  const selected = value ? parseISO(value) : undefined;
  return (
    <div className="grid gap-1.5">
      <span>{label}</span>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger render={<Button type="button" variant="outline" className="h-11 justify-start" />}>
          <CalendarDays aria-hidden />
          <span className="sr-only">{label}</span>
          {selected ? format(selected, "P", { locale }) : t("chooseDate")}
        </PopoverTrigger>
        <PopoverContent className="w-auto p-2" aria-label={label}>
          <Calendar mode="single" locale={locale} selected={selected} defaultMonth={selected}
            onSelect={(day) => {
              change(day ? format(day, "yyyy-MM-dd") : "");
              setOpen(false);
            }} />
          <Button type="button" variant="ghost" className="w-full" onClick={() => {
            change("");
            setOpen(false);
          }}>{t("clearDate")}</Button>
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
  const { register, handleSubmit, control, reset, formState: { errors } } = useForm<Filters>({
    resolver: zodResolver(filterSchema),
    defaultValues: list.filters,
  });

  return (
    <form role="search" onSubmit={handleSubmit(list.apply)}
      className="space-y-4 rounded-xl border bg-card p-4 text-sm font-medium">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <label className="grid gap-1.5">
          {t("search")}
          <Input type="search" className="h-11" maxLength={100} {...register("search")} />
          {errors.search && <span role="alert" className="text-destructive">{t("tooLong")}</span>}
        </label>
        {(["from_date", "to_date"] as const).map((name) => (
          <Controller key={name} name={name} control={control} render={({ field }) => (
            <DateFilter label={t(name)} value={field.value} change={field.onChange} />
          )} />
        ))}
        {(["source", "sort_by", "sort_order"] as const).map((name) => (
          <div key={name} className="grid min-w-0 gap-1.5">
            <span>{t(name)}</span>
            <Controller name={name} control={control} render={({ field }) => (
              <Select value={field.value} onValueChange={(value) => field.onChange(value ?? "")}>
                <SelectTrigger aria-label={t(name)} ref={field.ref}>
                  <SelectValue>{t(field.value || "all")}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {options[name].map((value) => (
                    <SelectItem key={value} value={value}>{t(value || "all")}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )} />
          </div>
        ))}
      </div>
      {errors.to_date && <p role="alert" className="text-destructive">{t("invalidRange")}</p>}
      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit" className="h-11"><Search aria-hidden />{t("apply")}</Button>
        <Button type="button" variant="outline" className="h-11" onClick={() => {
          reset({ ...defaults, search: "" });
          list.clear();
        }}><RotateCcw aria-hidden />{t("reset")}</Button>
        {(["pet_id", "clinic_id"] as const).map((field) => {
          if (!list.state[field]) return null;
          const name = field === "pet_id" ? list.petName : list.clinicName;
          return (
            <Button key={field} type="button" variant="secondary" className="h-auto min-h-11 max-w-full whitespace-normal"
              onClick={() => list.filterBy(field)}>
              <span className="sr-only">{t("remove")}</span>
              <span className="wrap-anywhere">{t(field === "pet_id" ? "pet" : "clinic")}{name && " · " + name}</span>
              <X aria-hidden />
            </Button>
          );
        })}
      </div>
    </form>
  );
}
