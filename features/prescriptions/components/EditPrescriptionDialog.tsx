"use client";

import { useRef, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { useForm, useWatch, Controller } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { DatePickerField } from "@/components/ui/date-picker";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "@/components/ui/toast";
import { ApiError } from "@/lib/errors";
import { isPrescriptionGone } from "../hooks/prescription-gone";
import { useUpdatePrescription } from "../hooks/use-update-prescription";
import {
  changedPrescriptionFields,
  editPrescriptionSchema,
  type EditPrescriptionFields,
  type EditPrescriptionValues,
  type UpdatePrescriptionPayload,
} from "../schemas/prescription.schema";
import type { Prescription } from "../types/prescription.types";
import { FormField } from "./MedicineFields";

// The API explains these in the user's language.
const EXPLAINED_STATUSES = [400, 403];

// The dialog unmounts it on close, so every opening starts with current values.
function EditPrescriptionForm({
  prescription,
  error,
  isSaving,
  onSubmit,
  onCancel,
}: {
  prescription: Prescription;
  error: string | null;
  isSaving: boolean;
  onSubmit: (payload: UpdatePrescriptionPayload) => Promise<void>;
  onCancel: () => void;
}) {
  const t = useTranslations("prescriptions");
  const form = useTranslations("prescriptions.form");
  // What the form opened with. A refresh in the background must not make an
  // untouched field look changed.
  const [opened] = useState<EditPrescriptionValues>(() => ({
    issued_at: prescription.issued_at,
    instructions: prescription.instructions?.trim() || null,
  }));
  const {
    control,
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<EditPrescriptionFields, unknown, EditPrescriptionValues>({
    resolver: zodResolver(editPrescriptionSchema),
    defaultValues: { ...opened, instructions: opened.instructions ?? "" },
  });
  const [issued_at, instructions] = useWatch({
    control,
    name: ["issued_at", "instructions"],
  });
  const changes = changedPrescriptionFields(opened, {
    issued_at,
    instructions,
  });
  const isUnchanged = Object.keys(changes).length === 0;

  return (
    <form
      noValidate
      onSubmit={handleSubmit((values) =>
        onSubmit(changedPrescriptionFields(opened, values)),
      )}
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
        <Button
          type="submit"
          className="h-11"
          disabled={isSaving || isUnchanged}
        >
          {t(isSaving ? "form.saving" : "edit.submit")}
        </Button>
      </div>
    </form>
  );
}

export function EditPrescriptionDialog({
  viewerId,
  prescription,
  open,
  onOpenChange,
}: {
  viewerId: string;
  prescription: Prescription;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const t = useTranslations("prescriptions.edit");
  // Set at once, while the disabled button waits for the next render.
  const saving = useRef(false);
  const { mutateAsync, reset, error, isPending } = useUpdatePrescription(
    viewerId,
    prescription,
  );

  function changeOpen(next: boolean) {
    if (isPending) return;
    reset();
    onOpenChange(next);
  }

  function finish(type: "success" | "info", description: string) {
    toast.add({ type, description, priority: "high" });
    onOpenChange(false);
  }

  async function save(payload: UpdatePrescriptionPayload) {
    if (saving.current) return;
    saving.current = true;
    try {
      await mutateAsync(payload);
    } catch (failure) {
      // Other failures stay in the form, with everything the user typed.
      if (isPrescriptionGone(failure)) finish("info", t("not_found"));
      return;
    } finally {
      saving.current = false;
    }
    finish("success", t("success"));
  }

  function errorText() {
    if (!error || isPrescriptionGone(error)) return null;
    return error instanceof ApiError &&
      EXPLAINED_STATUSES.includes(error.statusCode)
      ? error.message
      : t("error");
  }

  return (
    // A click outside must not throw away a half-filled form.
    <Dialog open={open} onOpenChange={changeOpen} disablePointerDismissal>
      <DialogContent
        className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl sm:p-6"
        showCloseButton={!isPending}
      >
        <DialogHeader className="pr-8">
          <DialogTitle>{t("title")}</DialogTitle>
          <DialogDescription>{t("description")}</DialogDescription>
        </DialogHeader>
        <EditPrescriptionForm
          prescription={prescription}
          error={errorText()}
          isSaving={isPending}
          onSubmit={save}
          onCancel={() => changeOpen(false)}
        />
      </DialogContent>
    </Dialog>
  );
}
