"use client";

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

import { useUpdateClinicStatus } from "../../hooks/use-update-clinic-status";
import type { Clinic } from "../../types/clinic.types";

interface ChangeClinicStatusDialogProps {
  open: boolean;
  clinic: Clinic | null;
  onOpenChange: (open: boolean) => void;
}

export function ChangeClinicStatusDialog({
  open,
  clinic,
  onOpenChange,
}: ChangeClinicStatusDialogProps) {
  const t = useTranslations("clinics.admin.statusDialog");
  const { mutateAsync: changeStatus, isPending } = useUpdateClinicStatus();

  const isActive = clinic?.is_active ?? false;
  const isDeactivate = isActive;

  const handleConfirm = async () => {
    if (!clinic) return;

    try {
      await changeStatus({
        id: clinic.id,
        payload: { is_active: !isActive },
      });

      toast.add({
        type: "success",
        title: isDeactivate
          ? t("deactivate.successTitle")
          : t("activate.successTitle"),
        description: isDeactivate
          ? t("deactivate.successDescription", { name: clinic.name })
          : t("activate.successDescription", { name: clinic.name }),
        priority: "high",
      });

      onOpenChange(false);
    } catch {
      toast.add({
        type: "error",
        title: t("errorTitle"),
        description: t("errorDescription"),
        priority: "high",
      });
    }
  };

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {isDeactivate ? t("deactivate.title") : t("activate.title")}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {isDeactivate
              ? t("deactivate.description", { name: clinic?.name ?? "" })
              : t("activate.description", { name: clinic?.name ?? "" })}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>
            {t("cancel")}
          </AlertDialogCancel>
          <AlertDialogAction
            type="button"
            onClick={() => void handleConfirm()}
            disabled={isPending}
            className={
              isDeactivate
                ? "bg-amber-600 text-white hover:bg-amber-700 dark:bg-amber-700 dark:hover:bg-amber-800"
                : "bg-[#853653] text-white hover:bg-[#71304A] dark:bg-primary dark:text-primary-foreground dark:hover:bg-primary/80"
            }
          >
            {isPending ? (
              <>
                <Loader2
                  className="mr-2 h-4 w-4 animate-spin"
                  aria-hidden="true"
                />
                {t("pending")}
              </>
            ) : isDeactivate ? (
              t("deactivate.confirm")
            ) : (
              t("activate.confirm")
            )}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
