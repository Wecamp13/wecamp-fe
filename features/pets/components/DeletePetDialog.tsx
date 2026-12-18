import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { LoaderCircle } from "lucide-react";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { ApiError } from "@/lib/errors";
import type { useDeletePet } from "../hooks/use-delete-pet";

export function DeletePetDialog({ name, deletion }: {
  name: string;
  deletion: ReturnType<typeof useDeletePet>;
}) {
  const t = useTranslations("pets.delete");
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const cancel = useRef<HTMLButtonElement>(null);
  const locked = useRef(false);
  const busy = deletion.isPending || deletion.isSuccess;
  const status = deletion.error instanceof ApiError ? deletion.error.statusCode : undefined;
  const error = status === 503 || !status ? t("unconfirmed") : t("failed");

  function confirm() {
    if (!open || busy || locked.current) return;
    locked.current = true;
    deletion.mutate(undefined, {
      onSuccess: () => {
        toast.add({ type: "success", title: t("success", { name }) });
        router.replace("/customer/pets");
      },
      onError: () => { locked.current = false; },
    });
  }

  return (
    <section className="flex flex-col gap-4 border-t pt-6 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0 space-y-1">
        <h2 className="text-lg font-semibold">{t("heading")}</h2>
        <p className="max-w-prose text-sm leading-6 text-muted-foreground">{t("hint", { name })}</p>
      </div>
      <AlertDialog open={open} onOpenChange={(next) => {
        if (busy || locked.current) return;
        if (!next) deletion.reset();
        setOpen(next);
      }}>
        <AlertDialogTrigger render={
          <Button type="button" variant="outline"
            className="h-auto min-h-11 max-w-full rounded-xl border-destructive/60 text-wrap text-destructive hover:bg-destructive/10 hover:text-destructive sm:max-w-64" />
        }>
          {t("trigger", { name })}
        </AlertDialogTrigger>
        <AlertDialogContent initialFocus={cancel}
          className="customer-shell max-h-[90dvh] w-[calc(100%-2rem)] overflow-y-auto rounded-2xl [overflow-wrap:anywhere]">
          <AlertDialogHeader>
            <AlertDialogTitle>{t("title", { name })}</AlertDialogTitle>
            <AlertDialogDescription className="leading-6">{t("description", { name })}</AlertDialogDescription>
          </AlertDialogHeader>
          {deletion.isError && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <AlertDialogFooter>
            <AlertDialogCancel ref={cancel} disabled={busy} className="min-h-11 rounded-xl">
              {t("cancel")}
            </AlertDialogCancel>
            <AlertDialogAction type="button" disabled={busy} onClick={confirm}
              className="min-h-11 rounded-xl bg-red-700 text-white hover:bg-red-800">
              {busy && <LoaderCircle aria-hidden className="motion-safe:animate-spin" />}
              <span aria-live="polite">{t(busy ? "pending" : "confirm")}</span>
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
