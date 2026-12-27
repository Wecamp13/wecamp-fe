"use client";

import { useTranslations } from "next-intl";
import type { Ref } from "react";

import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Clinic } from "@/features/clinics/types/clinic.types";

export const CLINIC_FIELD_ID = "notification-clinic";

interface ClinicSelectProps {
  clinics: Clinic[];
  value: Clinic | undefined;
  // Already translated.
  error?: string;
  onChange: (id: string) => void;
  onBlur: () => void;
  triggerRef: Ref<HTMLButtonElement>;
}

export function ClinicSelect({
  clinics,
  value,
  error,
  onChange,
  onBlur,
  triggerRef,
}: ClinicSelectProps) {
  const t = useTranslations("notifications.clinic_send.clinic");
  // Someone can lose their last clinic while the form is open.
  const isEmpty = !clinics.length;
  const isInvalid = isEmpty || Boolean(error);

  return (
    <Field data-invalid={isInvalid}>
      <FieldLabel htmlFor={CLINIC_FIELD_ID}>{t("label")}</FieldLabel>
      <Select
        value={value?.id ?? null}
        onOpenChange={(open, details) => {
          // There would be nothing in the list. It can become empty while it is
          // open, and then it still has to close.
          if (open && isEmpty) details.cancel();
        }}
        onValueChange={(id) => id && onChange(id)}
      >
        <SelectTrigger
          id={CLINIC_FIELD_ID}
          ref={triggerRef}
          className="min-w-0"
          aria-required="true"
          aria-invalid={isInvalid}
          aria-describedby={`${CLINIC_FIELD_ID}-hint${error ? ` ${CLINIC_FIELD_ID}-error` : ""}`}
          onBlur={onBlur}
        >
          <SelectValue className="min-w-0" placeholder={t("placeholder")}>
            {value ? <span className="truncate">{value.name}</span> : null}
          </SelectValue>
        </SelectTrigger>
        <SelectContent
          alignItemWithTrigger={false}
          className="max-w-(--anchor-width)"
        >
          {clinics.map((clinic) => (
            <SelectItem
              key={clinic.id}
              value={clinic.id}
              disabled={!clinic.is_active}
              className="min-h-11 *:whitespace-normal"
            >
              <span className="min-w-0 wrap-anywhere">
                <span className="block">
                  {clinic.name}
                  {!clinic.is_active && ` (${t("inactive")})`}
                </span>
                {/* Tells clinics with the same name apart. */}
                <span className="block text-xs text-muted-foreground">
                  {[clinic.address, clinic.city].filter(Boolean).join(", ")}
                </span>
              </span>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <FieldDescription id={`${CLINIC_FIELD_ID}-hint`}>
        {t(isEmpty ? "empty" : "hint")}
      </FieldDescription>
      {error && (
        <FieldError id={`${CLINIC_FIELD_ID}-error`}>{error}</FieldError>
      )}
    </Field>
  );
}
