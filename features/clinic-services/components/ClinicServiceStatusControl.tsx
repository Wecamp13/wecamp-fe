"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { ApiError } from "@/lib/errors";
import { Button } from "@/components/ui/button";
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
import { useUpdateClinicServiceStatus } from "../hooks/use-update-clinic-service-status";

interface ClinicServiceStatusControlProps {
  clinicId: string;
  serviceId: string;
  serviceName: string;
  initialIsActive: boolean;
  canManage: boolean;
  onStatusChange?: (isActive: boolean) => void;
}

export function ClinicServiceStatusControl({
  clinicId,
  serviceId,
  serviceName,
  initialIsActive,
  canManage,
  onStatusChange,
}: ClinicServiceStatusControlProps) {
  const t = useTranslations("clinicServices.statusControl");
  const [isActive, setIsActive] = useState(initialIsActive);
  const mutation = useUpdateClinicServiceStatus(clinicId, serviceId);
  const isSaving = mutation.isPending;
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const error = mutation.error;

  async function saveStatus(nextIsActive: boolean) {
    mutation.reset();

    try {
      const service = await mutation.mutateAsync(nextIsActive);
      setIsActive(service.is_active);
      onStatusChange?.(service.is_active);
    } catch {
      // Keep the last confirmed state until the API accepts the change.
    } finally {
      setIsConfirmOpen(false);
    }
  }

  return (
    <div className="flex flex-col items-start gap-2" aria-busy={isSaving}>
      <span
        className={
          isActive
            ? "inline-flex rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-medium text-emerald-800"
            : "inline-flex rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground"
        }
        aria-live="polite"
      >
        {isActive ? t("active") : t("inactive")}
      </span>

      {canManage && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={isSaving}
          onClick={() => {
            mutation.reset();
            if (isActive) setIsConfirmOpen(true);
            else void saveStatus(true);
          }}
          aria-label={
            isActive
              ? t("deactivateService", { name: serviceName })
              : t("activateService", { name: serviceName })
          }
        >
          {isSaving ? t("saving") : isActive ? t("deactivate") : t("activate")}
        </Button>
      )}

      {error && (
        <p className="max-w-xs text-sm text-destructive" role="alert">
          {error instanceof ApiError && error.statusCode === 403
            ? t("permissionError")
            : error instanceof ApiError &&
                (error.statusCode === 409 || error.statusCode === 422)
              ? t("appointmentConflict")
              : error instanceof ApiError && error.statusCode === 404
                ? t("notFoundError")
                : t("saveError")}
        </p>
      )}

      <AlertDialog open={isConfirmOpen} onOpenChange={setIsConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("confirmTitle")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("confirmDescription", { name: serviceName })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isSaving}>{t("cancel")}</AlertDialogCancel>
            <AlertDialogAction
              disabled={isSaving}
              onClick={() => void saveStatus(false)}
            >
              {isSaving ? t("saving") : t("confirmDeactivate")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
