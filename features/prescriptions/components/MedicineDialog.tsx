"use client";

import { useRef } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { useForm, useWatch } from "react-hook-form";

import { Button } from "@/components/ui/button";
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
import {
  changedMedicineFields,
  emptyPrescriptionItem,
  prescriptionItemSchema,
  type PrescriptionItemFields,
  type PrescriptionItemPayload,
} from "../schemas/prescription.schema";
import type { PrescriptionItem } from "../types/prescription.types";
import { MedicineFields } from "./MedicineFields";

// The API explains these in the user's language.
const EXPLAINED_STATUSES = [400, 403];

// The dialog unmounts it on close, so every opening starts again from the
// medicine, or empty without one.
function MedicineForm({
  medicine,
  submitLabel,
  error,
  isSaving,
  onSubmit,
  onCancel,
}: {
  medicine?: PrescriptionItemPayload;
  submitLabel: string;
  error: string | null;
  isSaving: boolean;
  onSubmit: (payload: PrescriptionItemPayload) => Promise<void>;
  onCancel: () => void;
}) {
  const t = useTranslations("prescriptions");
  const {
    control,
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<PrescriptionItemFields, unknown, PrescriptionItemPayload>({
    resolver: zodResolver(prescriptionItemSchema),
    defaultValues: medicine
      ? {
          medication_name: medicine.medication_name,
          dosage: medicine.dosage,
          frequency: medicine.frequency,
          duration_days: String(medicine.duration_days),
          instructions: medicine.instructions ?? "",
        }
      : emptyPrescriptionItem,
  });
  const values = useWatch({
    control,
    compute: (fields: PrescriptionItemFields) => fields,
  });
  const isUnchanged =
    medicine !== undefined &&
    Object.keys(changedMedicineFields(medicine, values)).length === 0;

  return (
    <form
      noValidate
      onSubmit={handleSubmit(onSubmit)}
      className="min-w-0 space-y-5"
    >
      <fieldset disabled={isSaving} className="min-w-0 space-y-4">
        <MedicineFields register={(name) => register(name)} errors={errors} />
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
        <Button type="submit" className="h-11" disabled={isSaving || isUnchanged}>
          {isSaving ? t("form.saving") : submitLabel}
        </Button>
      </div>
    </form>
  );
}

export interface MedicineDialogText {
  title: string;
  description: string;
  submit: string;
  not_found: string;
  error: string;
}

// The dialog around the medicine form, for adding and for editing. With a
// medicine it starts from its values, and Save waits for a change.
export function MedicineDialog({
  text,
  medicine,
  mutation: { error, isPending, reset },
  open,
  onOpenChange,
  onSave,
}: {
  text: MedicineDialogText;
  medicine?: PrescriptionItem;
  mutation: { error: Error | null; isPending: boolean; reset: () => void };
  open: boolean;
  onOpenChange: (open: boolean) => void;
  // Saves, and returns the message to show.
  onSave: (payload: PrescriptionItemPayload) => Promise<string>;
}) {
  // Set at once, while the disabled button waits for the next render.
  const saving = useRef(false);

  function changeOpen(next: boolean) {
    if (isPending) return;
    reset();
    onOpenChange(next);
  }

  function finish(type: "success" | "info", description: string) {
    toast.add({ type, description, priority: "high" });
    onOpenChange(false);
  }

  async function save(payload: PrescriptionItemPayload) {
    if (saving.current) return;
    saving.current = true;
    let success: string;
    try {
      success = await onSave(payload);
    } catch (failure) {
      // Other failures stay in the form, with everything the user typed.
      if (isPrescriptionGone(failure)) finish("info", text.not_found);
      return;
    } finally {
      saving.current = false;
    }
    finish("success", success);
  }

  function errorText() {
    if (!error || isPrescriptionGone(error)) return null;
    return error instanceof ApiError &&
      EXPLAINED_STATUSES.includes(error.statusCode)
      ? error.message
      : text.error;
  }

  return (
    // A click outside must not throw away a half-filled form.
    <Dialog open={open} onOpenChange={changeOpen} disablePointerDismissal>
      <DialogContent
        className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl sm:p-6"
        showCloseButton={!isPending}
      >
        <DialogHeader className="pr-8">
          <DialogTitle>{text.title}</DialogTitle>
          <DialogDescription>{text.description}</DialogDescription>
        </DialogHeader>
        <MedicineForm
          // Another medicine never starts with the values of the last one.
          key={medicine?.id}
          medicine={medicine}
          submitLabel={text.submit}
          error={errorText()}
          isSaving={isPending}
          onSubmit={save}
          onCancel={() => changeOpen(false)}
        />
      </DialogContent>
    </Dialog>
  );
}
