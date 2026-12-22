import { useRef } from "react";
import { useTranslations } from "next-intl";
import { LoaderCircle } from "lucide-react";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";

type Props = {
  name: string;
  description: string;
  ownerLabel?: string;
  open: boolean;
  busy: boolean;
  error?: string;
  cannotConfirm?: boolean;
  onConfirm: () => Promise<void>;
  onClose: () => void;
  returnFocus: () => HTMLElement | null;
  className?: string;
};

export function DeletePetDialog({
  name, description, ownerLabel, open, busy, error, cannotConfirm,
  onConfirm, onClose, returnFocus, className = "",
}: Props) {
  const t = useTranslations("pets.delete");
  const cancel = useRef<HTMLButtonElement>(null);
  const locked = useRef(false);

  async function confirm() {
    if (!open || busy || locked.current || cannotConfirm) return;
    locked.current = true;
    try {
      await onConfirm();
    } finally {
      locked.current = false;
    }
  }

  return (
    <AlertDialog open={open} onOpenChange={(next) => {
      if (!next && !busy && !locked.current) onClose();
    }}>
      <AlertDialogContent initialFocus={cancel} finalFocus={returnFocus}
        className={`${className} max-h-[90dvh] w-[calc(100%-2rem)] overflow-y-auto rounded-2xl wrap-anywhere`}>
        <AlertDialogHeader>
          <AlertDialogTitle>{t("title", { name })}</AlertDialogTitle>
          <AlertDialogDescription className="leading-6">{description}</AlertDialogDescription>
        </AlertDialogHeader>
        {ownerLabel && <p className="text-sm text-muted-foreground">{ownerLabel}</p>}
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <AlertDialogFooter>
          <AlertDialogCancel ref={cancel} disabled={busy} className="min-h-11 rounded-xl">
            {t("cancel")}
          </AlertDialogCancel>
          <AlertDialogAction type="button" disabled={busy || cannotConfirm} onClick={confirm}
            className="min-h-11 rounded-xl bg-red-700 text-white hover:bg-red-800">
            {busy && <LoaderCircle aria-hidden className="motion-safe:animate-spin" />}
            <span aria-live="polite">{t(busy ? "pending" : "confirm")}</span>
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
