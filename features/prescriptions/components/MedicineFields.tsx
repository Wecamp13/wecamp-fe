"use client";

import { useTranslations } from "next-intl";
import type {
  FieldError as FormFieldError,
  FieldErrors,
  UseFormRegisterReturn,
} from "react-hook-form";

import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  MAX_DURATION_DAYS,
  type PrescriptionItemFields,
} from "../schemas/prescription.schema";

export function FormField({
  label,
  registration,
  error,
  required = false,
  multiline = false,
  ...input
}: {
  label: string;
  registration: UseFormRegisterReturn;
  error?: FormFieldError;
  required?: boolean;
  multiline?: boolean;
  type?: "date";
  inputMode?: "numeric";
  placeholder?: string;
}) {
  const t = useTranslations("prescriptions.form");
  const id = `prescription-${registration.name}`;
  const props = {
    ...registration,
    ...input,
    id,
    "aria-required": required,
    "aria-invalid": Boolean(error),
    "aria-describedby": error ? `${id}-error` : undefined,
  };

  return (
    <Field data-invalid={Boolean(error)}>
      <FieldLabel htmlFor={id}>
        {label}
        {required && <span aria-hidden> *</span>}
      </FieldLabel>
      {multiline ? <Textarea {...props} rows={2} /> : <Input {...props} />}
      {error?.message && (
        <FieldError id={`${id}-error`}>
          {t(error.message, { max: String(MAX_DURATION_DAYS) })}
        </FieldError>
      )}
    </Field>
  );
}

// The fields of one medicine, for every form that writes medicines.
export function MedicineFields({
  register,
  errors,
}: {
  register: (name: keyof PrescriptionItemFields) => UseFormRegisterReturn;
  errors?: FieldErrors<PrescriptionItemFields>;
}) {
  const t = useTranslations("prescriptions");

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          label={t("items.medication_name")}
          required
          placeholder={t("form.medication_name_placeholder")}
          registration={register("medication_name")}
          error={errors?.medication_name}
        />
        <FormField
          label={t("items.dosage")}
          required
          placeholder={t("form.dosage_placeholder")}
          registration={register("dosage")}
          error={errors?.dosage}
        />
        <FormField
          label={t("items.frequency")}
          required
          placeholder={t("form.frequency_placeholder")}
          registration={register("frequency")}
          error={errors?.frequency}
        />
        <FormField
          label={t("form.duration_days")}
          required
          inputMode="numeric"
          placeholder={t("form.duration_days_placeholder")}
          registration={register("duration_days")}
          error={errors?.duration_days}
        />
      </div>
      <FormField
        label={t("items.instructions")}
        multiline
        placeholder={t("form.item_instructions_placeholder")}
        registration={register("instructions")}
        error={errors?.instructions}
      />
    </>
  );
}
