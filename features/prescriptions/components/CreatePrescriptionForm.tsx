"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { Plus, Trash2 } from "lucide-react";
import {
  useFieldArray,
  useForm,
  type FieldError as FormFieldError,
  type UseFormRegisterReturn,
} from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { today } from "@/features/appointments/schemas/create-appointment.schema";
import {
  createPrescriptionSchema,
  emptyPrescriptionItem,
  MAX_DURATION_DAYS,
  type CreatePrescriptionFields,
  type CreatePrescriptionPayload,
} from "../schemas/prescription.schema";

function FormField({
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

export function CreatePrescriptionForm({
  error,
  isSaving,
  onSubmit,
  onCancel,
}: {
  error: string | null;
  isSaving: boolean;
  onSubmit: (payload: CreatePrescriptionPayload) => Promise<void>;
  onCancel: () => void;
}) {
  const t = useTranslations("prescriptions");
  const {
    control,
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<CreatePrescriptionFields, unknown, CreatePrescriptionPayload>({
    resolver: zodResolver(createPrescriptionSchema),
    defaultValues: {
      issued_at: today(),
      instructions: "",
      items: [emptyPrescriptionItem],
    },
  });
  const { fields, append, remove } = useFieldArray({ control, name: "items" });

  return (
    <form
      noValidate
      onSubmit={handleSubmit(onSubmit)}
      className="min-w-0 space-y-5"
    >
      <fieldset disabled={isSaving} className="min-w-0 space-y-5">
        <FormField
          label={t("columns.issued_at")}
          type="date"
          required
          registration={register("issued_at")}
          error={errors.issued_at}
        />
        <FormField
          label={t("form.general_instructions")}
          multiline
          placeholder={t("form.general_instructions_placeholder")}
          registration={register("instructions")}
          error={errors.instructions}
        />
        <section className="space-y-3">
          <h3 className="text-base font-semibold text-foreground">
            {t("items.title")}
          </h3>
          {fields.map((field, index) => {
            const itemErrors = errors.items?.[index];

            return (
              <div
                key={field.id}
                role="group"
                aria-labelledby={`prescription-${field.id}`}
                className="space-y-4 rounded-lg border bg-card p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <h4
                    id={`prescription-${field.id}`}
                    className="text-sm font-semibold text-foreground"
                  >
                    {t("form.medicine", { number: index + 1 })}
                  </h4>
                  <Button
                    type="button"
                    variant="ghost"
                    className="size-11 text-destructive hover:bg-destructive/10 hover:text-destructive"
                    aria-label={t("form.remove", { number: index + 1 })}
                    disabled={fields.length === 1}
                    onClick={() => remove(index)}
                  >
                    <Trash2 aria-hidden />
                  </Button>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField
                    label={t("items.medication_name")}
                    required
                    placeholder={t("form.medication_name_placeholder")}
                    registration={register(`items.${index}.medication_name`)}
                    error={itemErrors?.medication_name}
                  />
                  <FormField
                    label={t("items.dosage")}
                    required
                    placeholder={t("form.dosage_placeholder")}
                    registration={register(`items.${index}.dosage`)}
                    error={itemErrors?.dosage}
                  />
                  <FormField
                    label={t("items.frequency")}
                    required
                    placeholder={t("form.frequency_placeholder")}
                    registration={register(`items.${index}.frequency`)}
                    error={itemErrors?.frequency}
                  />
                  <FormField
                    label={t("form.duration_days")}
                    required
                    inputMode="numeric"
                    placeholder={t("form.duration_days_placeholder")}
                    registration={register(`items.${index}.duration_days`)}
                    error={itemErrors?.duration_days}
                  />
                </div>
                <FormField
                  label={t("items.instructions")}
                  multiline
                  placeholder={t("form.item_instructions_placeholder")}
                  registration={register(`items.${index}.instructions`)}
                  error={itemErrors?.instructions}
                />
              </div>
            );
          })}
          <Button
            type="button"
            variant="outline"
            className="h-11 w-full sm:w-auto"
            onClick={() => append(emptyPrescriptionItem)}
          >
            <Plus aria-hidden />
            {t("form.add_medicine")}
          </Button>
        </section>
      </fieldset>
      {error && (
        <p role="alert" className="text-sm text-destructive wrap-anywhere">
          {error}
        </p>
      )}
      <div className="flex flex-col-reverse gap-2 border-t pt-4 sm:flex-row sm:justify-end">
        <Button
          type="button"
          variant="outline"
          className="h-11"
          disabled={isSaving}
          onClick={onCancel}
        >
          {t("form.cancel")}
        </Button>
        <Button type="submit" className="h-11" disabled={isSaving}>
          {t(isSaving ? "form.saving" : "form.create")}
        </Button>
      </div>
    </form>
  );
}
