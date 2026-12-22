"use client";

import { useTranslations } from "next-intl";
import { Loader2 } from "lucide-react";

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

import useUser from "../hooks/use-user";
import type { User } from "../types/user.types";

interface ChangeUserStatusDialogProps {
  open: boolean;
  user: User | null;
  onOpenChange: (open: boolean) => void;
}

export default function ChangeUserStatusDialog({
  open,
  user,
  onOpenChange,
}: ChangeUserStatusDialogProps) {
  const t = useTranslations("users");
  const { useUserChangeStatus } = useUser();
  const { mutateAsync: changeStatus, isPending } = useUserChangeStatus();

  const isActive = user?.is_active ?? false;
  const isDeactivate = isActive;

  const handleConfirm = async () => {
    if (!user) return;

    try {
      await changeStatus({
        id: user.id,
        payload: { is_active: !isActive },
      });

      toast.add({
        type: "success",
        title: isDeactivate
          ? t("statusDialog.deactivate.success_title")
          : t("statusDialog.activate.success_title"),
        description: isDeactivate
          ? t("statusDialog.deactivate.success_description")
          : t("statusDialog.activate.success_description"),
        priority: "high",
      });

      onOpenChange(false);
    } catch {
      toast.add({
        type: "error",
        title: t("statusDialog.error_title"),
        description: t("statusDialog.error_description"),
        priority: "high",
      });
    }
  };

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {isDeactivate
              ? t("statusDialog.deactivate.title")
              : t("statusDialog.activate.title")}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {isDeactivate
              ? t("statusDialog.deactivate.description", {
                  name: user?.full_name ?? "",
                })
              : t("statusDialog.activate.description", {
                  name: user?.full_name ?? "",
                })}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>
            {t("statusDialog.cancel")}
          </AlertDialogCancel>
          <AlertDialogAction
            type="button"
            onClick={handleConfirm}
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
                  className="h-4 w-4 mr-2 animate-spin"
                  aria-hidden="true"
                />
                {t("statusDialog.pending")}
              </>
            ) : (
              <>
                {isDeactivate
                  ? t("statusDialog.deactivate.confirm")
                  : t("statusDialog.activate.confirm")}
              </>
            )}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}