"use client";

import { useRef } from "react";
import { useTranslations } from "next-intl";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "@/components/ui/toast";
import { ApiError } from "@/lib/errors";
import {
  isAlreadyCreated,
  useCreatePrescription,
} from "../hooks/use-create-prescription";
import type { CreatePrescriptionPayload } from "../schemas/prescription.schema";
import { CreatePrescriptionForm } from "./CreatePrescriptionForm";

// The API explains these in the user's language.
const EXPLAINED_STATUSES = [400, 403, 404];

export function CreatePrescriptionDialog({
  viewerId,
  medicalRecordId,
  open,
  onOpenChange,
  onReady,
}: {
  viewerId: string;
  medicalRecordId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  // The medical record has a prescription now, new or created by someone else.
  onReady?: () => void;
}) {
  const t = useTranslations("prescriptions.form");
  // Set at once, while the disabled button waits for the next render.
  const saving = useRef(false);
  const { mutateAsync, reset, error, isPending } = useCreatePrescription(
    viewerId,
    medicalRecordId,
  );

  function changeOpen(next: boolean) {
    if (isPending) return;
    reset();
    onOpenChange(next);
  }

  function finish(type: "success" | "info", description: string) {
    toast.add({ type, description, priority: "high" });
    onOpenChange(false);
    onReady?.();
  }

  async function save(payload: CreatePrescriptionPayload) {
    if (saving.current) return;
    saving.current = true;
    try {
      await mutateAsync(payload);
    } catch (failure) {
      // Other failures stay in the form, with everything the user typed.
      if (isAlreadyCreated(failure)) finish("info", t("already_exists"));
      return;
    } finally {
      saving.current = false;
    }
    finish("success", t("success"));
  }

  function errorText() {
    if (!error || isAlreadyCreated(error)) return null;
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
        <CreatePrescriptionForm
          error={errorText()}
          isSaving={isPending}
          onSubmit={save}
          onCancel={() => changeOpen(false)}
        />
      </DialogContent>
    </Dialog>
  );
}
