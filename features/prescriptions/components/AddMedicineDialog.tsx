"use client";

import { useRef } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";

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
import { useAddPrescriptionItem } from "../hooks/use-add-prescription-item";
import {
  emptyPrescriptionItem,
  prescriptionItemSchema,
  type PrescriptionItemFields,
  type PrescriptionItemPayload,
} from "../schemas/prescription.schema";
import type { Prescription } from "../types/prescription.types";
import { MedicineFields } from "./MedicineFields";

// The API explains these in the user's language.
const EXPLAINED_STATUSES = [400, 403];

// The dialog unmounts it on close, so every opening starts empty.
function AddMedicineForm({
  error,
  isSaving,
  onSubmit,
  onCancel,
}: {
  error: string | null;
  isSaving: boolean;
  onSubmit: (payload: PrescriptionItemPayload) => Promise<void>;
  onCancel: () => void;
}) {
  const t = useTranslations("prescriptions");
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<PrescriptionItemFields, unknown, PrescriptionItemPayload>({
    resolver: zodResolver(prescriptionItemSchema),
    defaultValues: emptyPrescriptionItem,
  });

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
        <Button type="submit" className="h-11" disabled={isSaving}>
          {t(isSaving ? "form.saving" : "add_medicine.submit")}
        </Button>
      </div>
    </form>
  );
}

export function AddMedicineDialog({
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
  const t = useTranslations("prescriptions.add_medicine");
  // Set at once, while the disabled button waits for the next render.
  const saving = useRef(false);
  const { mutateAsync, reset, error, isPending } = useAddPrescriptionItem(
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

  async function save(payload: PrescriptionItemPayload) {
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
        <AddMedicineForm
          error={errorText()}
          isSaving={isPending}
          onSubmit={save}
          onCancel={() => changeOpen(false)}
        />
      </DialogContent>
    </Dialog>
  );
}
