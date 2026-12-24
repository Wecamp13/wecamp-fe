"use client";

import { useState } from "react";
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

import { useDeleteClinic } from "../../hooks/use-delete-clinic";
import type { Clinic } from "../../types/clinic.types";

interface DeleteClinicDialogProps {
  open: boolean;
  clinic: Clinic | null;
  onOpenChange: (open: boolean) => void;
  onDeleted?: (clinic: Clinic) => void;
}

function deleteErrorKey(error: unknown) {
  if (!(error instanceof ApiError)) {
    return "generic";
  }

  switch (error.statusCode) {
    case 400:
      return "invalid";
    case 401:
      return "unauthorized";
    case 403:
      return "forbidden";
    case 404:
      return "notFound";
    case 409:
    case 422:
      return "policy";
    default:
      return "generic";
  }
}

export function DeleteClinicDialog({
  open,
  clinic,
  onOpenChange,
  onDeleted,
}: DeleteClinicDialogProps) {
  const t = useTranslations("clinics.admin.deleteDialog");
  const { mutateAsync: deleteClinic, isPending } = useDeleteClinic();
  const [submitError, setSubmitError] = useState<string | null>(null);

  const handleOpenChange = (next: boolean) => {
    if (isPending) return;
    if (!next) setSubmitError(null);
    onOpenChange(next);
  };

  const handleConfirm = async () => {
    if (!clinic) return;

    setSubmitError(null);

    try {
      await deleteClinic(clinic.id);

      toast.add({
        type: "success",
        title: t("successTitle"),
        description: t("successDescription", { name: clinic.name }),
        priority: "high",
      });

      onOpenChange(false);
      onDeleted?.(clinic);
    } catch (error) {
      const message = t(`errors.${deleteErrorKey(error)}`);
      setSubmitError(message);
      toast.add({
        type: "error",
        title: t("errorTitle"),
        description: message,
        priority: "high",
      });
    }
  };

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t("title")}</AlertDialogTitle>
          <AlertDialogDescription>
            {t("description", { name: clinic?.name ?? "" })}
          </AlertDialogDescription>
        </AlertDialogHeader>
        {submitError ? (
          <p role="alert" className="text-sm text-destructive">
            {submitError}
          </p>
        ) : null}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>
            {t("cancel")}
          </AlertDialogCancel>
          <AlertDialogAction
            type="button"
            onClick={() => void handleConfirm()}
            disabled={isPending}
            className="bg-red-600 text-white hover:bg-red-700 dark:bg-red-700 dark:hover:bg-red-800"
          >
            {isPending ? (
              <>
                <Loader2
                  className="mr-2 h-4 w-4 animate-spin"
                  aria-hidden="true"
                />
                {t("pending")}
              </>
            ) : (
              t("confirm")
            )}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
