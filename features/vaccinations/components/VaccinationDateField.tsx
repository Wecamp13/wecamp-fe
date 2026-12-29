import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { addDays, format, parseISO } from "date-fns";
import { enUS, vi } from "date-fns/locale";
import { CalendarDays } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

export function VaccinationDateField({ label, value, onChange, error, id, required, inputRef, after }: {
  after?: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  id: string;
  required: boolean;
  inputRef: React.Ref<HTMLButtonElement>;
}) {
  const [open, setOpen] = useState(false);
  const locale = useLocale() === "vi" ? vi : enUS;
  const t = useTranslations("vaccinations");
  const selected = value ? parseISO(value) : undefined;
  const earliest = after ? addDays(parseISO(after), 1) : undefined;
  function select(day?: Date) {
    onChange(day ? format(day, "yyyy-MM-dd") : "");
    setOpen(false);
  }

  return (
    <div className="grid min-w-0 content-start gap-1.5">
      <label htmlFor={id}>{label}{required && " *"}</label>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger render={<Button type="button" variant="outline" className="min-h-11 justify-start" />}
          ref={inputRef} id={id} aria-invalid={!!error} aria-describedby={error ? id + "-error" : undefined}>
          <CalendarDays aria-hidden />
          {selected ? format(selected, "P", { locale }) : t("chooseDate")}
        </PopoverTrigger>
        <PopoverContent className="w-auto p-2" aria-label={label}>
          <Calendar mode="single" locale={locale} selected={selected}
            defaultMonth={selected && (!earliest || selected >= earliest) ? selected : earliest}
            disabled={earliest ? { before: earliest } : undefined} onSelect={select} />
          <Button type="button" variant="ghost" className="w-full" onClick={() => select()}>{t("clearDate")}</Button>
        </PopoverContent>
      </Popover>
      {error && <p role="alert" id={id + "-error"} className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
