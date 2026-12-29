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
import { useRemovePrescriptionItem } from "../hooks/use-remove-prescription-item";
import type { Prescription, PrescriptionItem } from "../types/prescription.types";

export function RemoveMedicineDialog({
  viewerId,
  prescription,
  medicine,
  isLast,
  open,
  onOpenChange,
}: {
  viewerId: string;
  prescription: Prescription;
  medicine: PrescriptionItem;
  // The prescription has no other medicine.
  isLast: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const t = useTranslations("prescriptions.remove_medicine");
  const { error, isPending, mutateAsync, reset } = useRemovePrescriptionItem(
    viewerId,
    prescription,
  );
  // Set at once, while the disabled button waits for the next render.
  const removing = useRef(false);

  function changeOpen(next: boolean) {
    if (isPending) return;
    reset();
    onOpenChange(next);
  }

  function finish(type: "success" | "info", description: string) {
    toast.add({ type, description, priority: "high" });
    onOpenChange(false);
  }

  async function remove() {
    if (removing.current) return;
    removing.current = true;
    try {
      await mutateAsync(medicine.id);
    } catch (failure) {
      // Other failures stay in the dialog.
      if (isPrescriptionGone(failure)) finish("info", t("not_found"));
      return;
    } finally {
      removing.current = false;
    }
    finish("success", t("success"));
  }

  function errorText() {
    if (!error || isPrescriptionGone(error)) return null;
    return error instanceof ApiError && error.statusCode === 403
      ? error.message
      : t("error");
  }

  const message = errorText();

  return (
    <AlertDialog open={open} onOpenChange={changeOpen}>
      {/* minmax(0,1fr) keeps a long medicine name inside the popup. */}
      <AlertDialogContent className="max-h-[calc(100dvh-2rem)] grid-cols-[minmax(0,1fr)] overflow-y-auto">
        <AlertDialogHeader className="grid-cols-[minmax(0,1fr)]">
          <AlertDialogTitle>{t("title")}</AlertDialogTitle>
          <AlertDialogDescription className="wrap-anywhere">
            {t("description", { name: medicine.medication_name })}
            {isLast && ` ${t("last")}`}
          </AlertDialogDescription>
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
            onClick={() => void remove()}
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
