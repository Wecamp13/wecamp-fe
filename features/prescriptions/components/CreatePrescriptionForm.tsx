"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { Plus, Trash2 } from "lucide-react";
import { useFieldArray, useForm, Controller } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { DatePickerField } from "@/components/ui/date-picker";
import { today } from "@/features/appointments/schemas/create-appointment.schema";
import {
  createPrescriptionSchema,
  emptyPrescriptionItem,
  type CreatePrescriptionFields,
  type CreatePrescriptionPayload,
} from "../schemas/prescription.schema";
import { FormField, MedicineFields } from "./MedicineFields";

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
  const form = useTranslations("prescriptions.form");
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
        <Controller
          name="issued_at"
          control={control}
          render={({ field }) => (
            <DatePickerField
              id="prescription-issued_at"
              label={t("columns.issued_at")}
              value={field.value}
              onChange={field.onChange}
              required
              error={
                errors.issued_at?.message
                  ? form(errors.issued_at.message)
                  : undefined
              }
              inputRef={field.ref}
              clearable
              clearLabel={form("clearDate")}
            />
          )}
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
          {fields.map((field, index) => (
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
              <MedicineFields
                register={(name) => register(`items.${index}.${name}`)}
                errors={errors.items?.[index]}
              />
            </div>
          ))}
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
