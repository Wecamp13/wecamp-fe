"use client";

import { useRef } from "react";
import { Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { toast } from "@/components/ui/toast";
import { ApiError } from "@/lib/errors";
import { isPrescriptionGone } from "../hooks/prescription-gone";
import {
  hasMedicines,
  useDeletePrescription,
} from "../hooks/use-delete-prescription";
import type { Prescription } from "../types/prescription.types";

export function DeletePrescriptionDialog({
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
  const t = useTranslations("prescriptions.delete");
  const { error, isPending, mutateAsync, reset } = useDeletePrescription(
    viewerId,
    prescription,
  );
  // Set at once, while the disabled button waits for the next render.
  const deleting = useRef(false);

  function changeOpen(next: boolean) {
    if (isPending) return;
    reset();
    onOpenChange(next);
  }

  function finish(type: "success" | "info", description: string) {
    toast.add({ type, description, priority: "high" });
    onOpenChange(false);
  }

  async function confirm() {
    if (deleting.current) return;
    deleting.current = true;
    try {
      await mutateAsync();
    } catch (failure) {
      // Other failures stay in the dialog.
      if (isPrescriptionGone(failure)) finish("info", t("not_found"));
      else if (hasMedicines(failure)) finish("info", t("has_medicines"));
      return;
    } finally {
      deleting.current = false;
    }
    finish("success", t("success"));
  }

  function errorText() {
    if (!error || isPrescriptionGone(error) || hasMedicines(error)) return null;
    return error instanceof ApiError && error.statusCode === 403
      ? error.message
      : t("error");
  }

  const message = errorText();

  return (
    <AlertDialog open={open} onOpenChange={changeOpen}>
      <AlertDialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto">
        <AlertDialogHeader>
          <AlertDialogTitle>{t("title")}</AlertDialogTitle>
          <AlertDialogDescription>{t("description")}</AlertDialogDescription>
        </AlertDialogHeader>
        {message && (
          <p role="alert" className="text-sm text-destructive wrap-anywhere">
            {message}
          </p>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending} className="h-11 min-h-11">
            {t("cancel")}
          </AlertDialogCancel>
          <AlertDialogAction
            type="button"
            onClick={() => void confirm()}
            disabled={isPending}
            className="h-11 min-h-11 bg-red-600 text-white hover:bg-red-700 dark:bg-red-700 dark:hover:bg-red-800"
          >
            {isPending && <Loader2 className="animate-spin" aria-hidden />}
            {t(isPending ? "pending" : "submit")}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
