import { useRef } from "react";
import { LoaderCircle } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import type { useDeleteVaccination } from "../hooks/use-delete-vaccination";

type Props = ReturnType<typeof useDeleteVaccination>["dialog"];

export function DeleteVaccinationDialog({ target, busy, error, onConfirm, onClose, returnFocus }: Props) {
  const t = useTranslations("vaccinations");
  const format = useFormatter();
  const cancel = useRef<HTMLButtonElement>(null);

  return (
    <AlertDialog open={!!target} onOpenChange={next => { if (!next) onClose(); }}>
      <AlertDialogContent initialFocus={cancel} finalFocus={returnFocus}
        className="max-h-[90dvh] overflow-y-auto wrap-anywhere">
        <AlertDialogHeader>
          <AlertDialogTitle>{t("delete.title")}</AlertDialogTitle>
          <AlertDialogDescription>{t("delete.description")}</AlertDialogDescription>
        </AlertDialogHeader>
        {target && (
          <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 rounded-lg bg-muted p-3 text-sm">
            <dt>{t("pet")}</dt><dd className="font-medium">{target.pet.name}</dd>
            <dt>{t("vaccine_name")}</dt><dd className="font-medium">{target.vaccine_name}</dd>
            <dt>{t("administered_at")}</dt>
            <dd className="font-medium">{format.dateTime(new Date(target.administered_at), {
              dateStyle: "medium", timeZone: "UTC",
            })}</dd>
          </dl>
        )}
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <AlertDialogFooter>
          <AlertDialogCancel ref={cancel} disabled={busy} className="min-h-11">{t("delete.cancel")}</AlertDialogCancel>
          <AlertDialogAction type="button" variant="destructive" className="min-h-11"
            disabled={busy || !!error} onClick={onConfirm}>
            {busy && <LoaderCircle aria-hidden className="motion-safe:animate-spin" />}
            <span aria-live="polite">{t(busy ? "delete.pending" : "delete.action")}</span>
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
