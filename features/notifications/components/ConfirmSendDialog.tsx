"use client";

import { Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import type { ComponentProps } from "react";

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

interface ConfirmSendDialogProps {
  open: boolean;
  title: string;
  description: string;
  isSending: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
  finalFocus?: ComponentProps<typeof AlertDialogContent>["finalFocus"];
}

export function ConfirmSendDialog({
  open,
  title,
  description,
  isSending,
  onOpenChange,
  onConfirm,
  finalFocus,
}: ConfirmSendDialogProps) {
  const t = useTranslations("notifications.send.confirm");

  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (!isSending) onOpenChange(next);
      }}
    >
      {/* minmax(0,1fr) keeps a long title inside the popup. */}
      <AlertDialogContent
        finalFocus={finalFocus}
        className="max-h-[calc(100dvh-2rem)] grid-cols-[minmax(0,1fr)] overflow-y-auto"
      >
        <AlertDialogHeader className="grid-cols-[minmax(0,1fr)]">
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription className="wrap-anywhere">
            {description}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isSending} className="h-11">
            {t("back")}
          </AlertDialogCancel>
          <AlertDialogAction
            type="button"
            className="h-11"
            disabled={isSending}
            onClick={onConfirm}
          >
            {isSending && (
              <Loader2 className="animate-spin" aria-hidden="true" />
            )}
            {t(isSending ? "sending" : "submit")}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
