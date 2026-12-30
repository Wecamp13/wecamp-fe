"use client";

import { useState } from "react";
import type { Ref } from "react";
import { useLocale } from "next-intl";
import { format, parseISO } from "date-fns";
import { enUS, vi } from "date-fns/locale";
import { CalendarDays, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/calendar-popover";

export type DatePickerFieldProps = {
  id?: string;
  label?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  error?: string;
  ariaInvalid?: boolean;
  ariaDescribedBy?: string;
  required?: boolean;
  disabled?: boolean;
  inputRef?: Ref<HTMLButtonElement>;
  onBlur?: (event: React.FocusEvent<HTMLButtonElement>) => void;
  minDate?: string | Date;
  maxDate?: string | Date;
  defaultMonth?: Date;
  clearable?: boolean;
  clearLabel?: string;
  className?: string;
};

function parseDate(value?: string | Date) {
  if (!value) return undefined;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? undefined : value;
  const parsed = parseISO(value);
  return Number.isNaN(parsed.getTime()) ? undefined : parsed;
}

export function DatePickerField({
  id,
  label,
  value,
  onChange,
  placeholder,
  error,
  ariaInvalid,
  ariaDescribedBy,
  required = false,
  disabled,
  inputRef,
  onBlur,
  minDate,
  maxDate,
  defaultMonth,
  clearable = false,
  clearLabel,
  className,
}: DatePickerFieldProps) {
  const [open, setOpen] = useState(false);
  const locale = useLocale() === "vi" ? vi : enUS;
  const selected = parseDate(value);
  const min = parseDate(minDate);
  const max = parseDate(maxDate);

  function select(day?: Date) {
    onChange(day ? format(day, "yyyy-MM-dd") : "");
    setOpen(false);
  }

  const disabledMatchers = [
    min ? { before: min } : null,
    max ? { after: max } : null,
  ].filter((matcher): matcher is { before: Date } | { after: Date } => matcher !== null);

  const errorId = id ? `${id}-error` : undefined;

  return (
    <div className="grid min-w-0 content-start gap-1.5">
      {label && (
        <label htmlFor={id}>
          {label}
          {required && <span aria-hidden className="text-primary"> *</span>}
        </label>
      )}

      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          render={
            <Button
              type="button"
              variant="outline"
              disabled={disabled}
              className={`min-h-11 w-full justify-start ${className ?? ""}`}
            />
          }
          id={id}
          ref={inputRef}
          onBlur={onBlur}
          aria-invalid={ariaInvalid || !!error}
          aria-describedby={error ? errorId : ariaDescribedBy}
          aria-required={required}
        >
          <CalendarDays aria-hidden className="size-4 shrink-0 text-muted-foreground" />
          <span className="truncate">
            {selected
              ? format(selected, "dd/MM/yyyy", { locale })
              : placeholder ?? label}
          </span>
        </PopoverTrigger>

        <PopoverContent className="w-auto rounded-lg p-2" align="start">
          <Calendar
            mode="single"
            locale={locale}
            selected={selected}
            defaultMonth={defaultMonth ?? selected}
            disabled={disabledMatchers.length ? disabledMatchers : undefined}
            onSelect={select}
          />
          {clearable && (
            <Button
              type="button"
              variant="ghost"
              className="mt-1 w-full"
              onClick={() => {
                onChange("");
                setOpen(false);
              }}
            >
              <X aria-hidden className="mr-2 size-4" />
              {clearLabel ?? "Clear"}
            </Button>
          )}
        </PopoverContent>
      </Popover>

      {error && (
        <p id={errorId} role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}