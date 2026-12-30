"use client";

import { useState } from "react";
import { Ban, Check } from "lucide-react";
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
  isActive: boolean;
  canManage: boolean;
  onStatusChange?: (isActive: boolean) => void;
  showStatusBadge?: boolean;
}

export function ClinicServiceStatusControl({
  clinicId,
  serviceId,
  serviceName,
  isActive,
  canManage,
  onStatusChange,
  showStatusBadge = true,
}: ClinicServiceStatusControlProps) {
  const t = useTranslations("clinicServices.statusControl");
  const mutation = useUpdateClinicServiceStatus(clinicId, serviceId);
  const isSaving = mutation.isPending;
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const error = mutation.error;

  async function saveStatus(nextIsActive: boolean) {
    mutation.reset();

    try {
      const service = await mutation.mutateAsync(nextIsActive);
      onStatusChange?.(service.is_active);
    } catch {
      // Keep the last confirmed state until the API accepts the change.
    } finally {
      setIsConfirmOpen(false);
    }
  }

  const actionLabel = isActive
    ? t("deactivateService", { name: serviceName })
    : t("activateService", { name: serviceName });

  return (
    <div
      className={showStatusBadge ? "flex flex-col items-start gap-2" : "contents"}
      aria-busy={isSaving}
    >
      {showStatusBadge ? (
        <span
          className={
            isActive
              ? "inline-flex rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-medium text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-400"
              : "inline-flex rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground"
          }
          aria-live="polite"
        >
          {isActive ? t("active") : t("inactive")}
        </span>
      ) : null}

      {canManage && (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          disabled={isSaving}
          className={
            isActive
              ? "h-8 w-8 text-amber-600 hover:bg-amber-50 hover:text-amber-700 dark:text-amber-400 dark:hover:bg-amber-950/40"
              : "h-8 w-8 text-emerald-600 hover:bg-emerald-50 hover:text-emerald-700 dark:text-emerald-400 dark:hover:bg-emerald-950/40"
          }
          onClick={() => {
            mutation.reset();
            if (isActive) setIsConfirmOpen(true);
            else void saveStatus(true);
          }}
          aria-label={actionLabel}
          title={actionLabel}
        >
          {isActive ? (
            <Ban aria-hidden className="h-4 w-4" />
          ) : (
            <Check aria-hidden className="h-4 w-4" />
          )}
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
