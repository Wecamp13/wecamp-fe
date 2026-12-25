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

import { useRemoveClinicAdmin } from "../../hooks/use-remove-clinic-admin";
import type { Clinic, ClinicAdminListItem } from "../../types/clinic.types";

interface RemoveClinicAdminDialogProps {
  open: boolean;
  clinic: Clinic;
  admin: ClinicAdminListItem | null;
  onOpenChange: (open: boolean) => void;
}

function removeErrorKey(error: unknown) {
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
    default:
      return "generic";
  }
}

export function RemoveClinicAdminDialog({
  open,
  clinic,
  admin,
  onOpenChange,
}: RemoveClinicAdminDialogProps) {
  const t = useTranslations("clinics.admin.removeDialog");
  const { mutateAsync: removeAdmin, isPending } = useRemoveClinicAdmin();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [alreadyRemoved, setAlreadyRemoved] = useState(false);

  const handleOpenChange = (next: boolean) => {
    if (isPending) return;
    if (!next) {
      setSubmitError(null);
      setAlreadyRemoved(false);
    }
    onOpenChange(next);
  };

  const handleConfirm = async () => {
    if (!admin) return;

    setSubmitError(null);

    try {
      await removeAdmin({ clinicId: clinic.id, userId: admin.user_id });

      toast.add({
        type: "success",
        title: t("successTitle"),
        description: t("successDescription", {
          name: admin.full_name,
          clinic: clinic.name,
        }),
        priority: "high",
      });

      onOpenChange(false);
    } catch (error) {
      // The Axios interceptor already shows a toast for HTTP errors.
      setSubmitError(t(`errors.${removeErrorKey(error)}`));
      setAlreadyRemoved(error instanceof ApiError && error.statusCode === 404);
    }
  };

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      {/* minmax(0,1fr) keeps long names and emails inside the popup. */}
      <AlertDialogContent className="max-h-[calc(100dvh-2rem)] grid-cols-[minmax(0,1fr)] overflow-y-auto">
        <AlertDialogHeader className="grid-cols-[minmax(0,1fr)]">
          <AlertDialogTitle>{t("title")}</AlertDialogTitle>
          <AlertDialogDescription className="wrap-anywhere">
            {t("description", {
              name: admin?.full_name ?? "",
              email: admin?.email ?? "",
              clinic: clinic.name,
            })}
          </AlertDialogDescription>
        </AlertDialogHeader>
        {submitError ? (
          <p role="alert" className="text-sm text-destructive">
            {submitError}
          </p>
        ) : null}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending} className="h-11 min-h-11">
            {alreadyRemoved ? t("close") : t("cancel")}
          </AlertDialogCancel>
          {!alreadyRemoved ? (
            <AlertDialogAction
              type="button"
              onClick={() => void handleConfirm()}
              disabled={isPending}
              className="h-11 min-h-11 bg-red-600 text-white hover:bg-red-700 dark:bg-red-700 dark:hover:bg-red-800"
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
          ) : null}
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
