"use client";

import { useRef, useState, useSyncExternalStore } from "react";
import { LoaderCircle } from "lucide-react";
import { useTranslations } from "next-intl";
import { AuthService } from "@/api/auth-service";
import { ApiError } from "@/lib/errors";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { ClinicService } from "../api/clinic-services-api";
import { useDeleteClinicService } from "../hooks/use-clinic-services";

const SERVICE_MANAGER_ROLES = ["ADMIN", "CLINIC_ADMIN"] as const;

function subscribeToAuthChanges() {
  return () => {};
}

function getCanManageServices() {
  return AuthService.hasAnyRole(SERVICE_MANAGER_ROLES);
}

type DeleteClinicServiceModalProps = {
  clinicId: string;
  service: Pick<ClinicService, "id" | "name">;
  isOpen: boolean;
  onClose: () => void;
};

export function DeleteClinicServiceModal({
  clinicId,
  service,
  isOpen,
  onClose,
}: DeleteClinicServiceModalProps) {
  const t = useTranslations("clinicServices.deleteModal");
  const canManageServices = useSyncExternalStore(
    subscribeToAuthChanges,
    getCanManageServices,
    () => false,
  );
  const [submitError, setSubmitError] = useState<string | null>(null);
  const submitLock = useRef(false);
  const deleteMutation = useDeleteClinicService(clinicId, service.id);

  function getSubmitError(error: unknown) {
    if (error instanceof ApiError) {
      if (error.statusCode === 400) {
        return t("invalidRequest");
      }
      if (error.statusCode === 403) {
        return t("forbidden");
      }
      if (error.statusCode === 404) {
        return t("notFound");
      }
      if (error.statusCode === 409) {
        return t("scheduledAppointments");
      }
    }

    return t("error");
  }

  async function handleDelete() {
    if (submitLock.current || deleteMutation.isPending) {
      return;
    }

    submitLock.current = true;
    setSubmitError(null);

    try {
      await deleteMutation.mutateAsync();
      toast.add({
        type: "success",
        title: t("success", { name: service.name }),
      });
      onClose();
    } catch (error) {
      setSubmitError(getSubmitError(error));
    } finally {
      submitLock.current = false;
    }
  }

  function handleOpenChange(nextOpen: boolean) {
    if (deleteMutation.isPending) {
      return;
    }

    if (!nextOpen) {
      setSubmitError(null);
      onClose();
    }
  }

  if (!canManageServices) {
    return null;
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogContent
        showCloseButton={!deleteMutation.isPending}
        className="max-w-lg rounded-2xl border border-[#E8DEE4] bg-white p-6 text-[#291F2B] dark:border-border dark:bg-card dark:text-card-foreground"
      >
        <DialogHeader>
          <DialogTitle className="text-xl font-bold text-[#291F2B] dark:text-foreground">
            {t("title")}
          </DialogTitle>
          <DialogDescription className="space-y-3 text-[#665B66] dark:text-muted-foreground">
            <span className="block">
              {t("confirmation", { name: service.name })}
            </span>
            <span className="block">{t("historyPreserved")}</span>
          </DialogDescription>
        </DialogHeader>

        {submitError ? (
          <p role="alert" className="text-sm text-destructive">
            {submitError}
          </p>
        ) : null}

        <DialogFooter className="-mx-6 -mb-6 mt-4 rounded-b-2xl border-[#E8DEE4] bg-[#FBF8F5] p-5 dark:border-border dark:bg-muted">
          <Button
            type="button"
            variant="outline"
            className="border-[#8F7D88] text-[#291F2B] hover:bg-[#F7E6EB] dark:border-input dark:text-foreground dark:hover:bg-accent dark:hover:text-accent-foreground"
            disabled={deleteMutation.isPending}
            onClick={onClose}
          >
            {t("cancel")}
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={deleteMutation.isPending}
            aria-busy={deleteMutation.isPending}
            onClick={() => void handleDelete()}
          >
            {deleteMutation.isPending ? (
              <>
                <LoaderCircle aria-hidden="true" className="animate-spin" />
                {t("deleting")}
              </>
            ) : (
              t("confirm")
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
