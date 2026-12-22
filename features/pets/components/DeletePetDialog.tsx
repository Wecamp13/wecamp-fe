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
import type { UseMutationResult } from "@tanstack/react-query";
import type { useDeletePet } from "../hooks/use-delete-pet";

type Props = {
  name: string;
} & (
  | { deletion: ReturnType<typeof useDeletePet>; admin?: undefined }
  | {
    deletion: UseMutationResult<void, Error, string>;
    admin: {
      target: { id: string; ownerName?: string } | null;
      close: () => void;
      onDeleted: () => void;
      returnFocus: () => HTMLElement | null;
    };
  }
);

export function DeletePetDialog(props: Props) {
  const { name, deletion, admin } = props;
  const t = useTranslations("pets.delete");
  const router = useRouter();
  const a = useTranslations("pets.admin");
  const [customerOpen, setCustomerOpen] = useState(false);
  const open = admin ? Boolean(admin.target) : customerOpen;
  const cancel = useRef<HTMLButtonElement>(null);
  const locked = useRef(false);
  const busy = deletion.isPending || deletion.isSuccess;
  const status = deletion.error instanceof ApiError ? deletion.error.statusCode : undefined;
  const uncertain = !status || status === 503 || (admin && status >= 500);
  const adminError = {
    400: a("deleteInvalid"),
    401: a("deleteExpired"),
    403: t("denied"),
    404: a("detailsMissing"),
  } as Partial<Record<number, string>>;
  const error = admin
    ? (status && adminError[status]) || (uncertain ? a("deleteUnconfirmed") : t("failed"))
    : uncertain ? t("unconfirmed") : t("failed");
  const cannotConfirm = Boolean(admin && deletion.isError &&
    (uncertain || (status && adminError[status])));

  function confirm() {
    if (!open || busy || locked.current || cannotConfirm) return;
    const onError = () => { locked.current = false; };
    if (props.admin) {
      const { target, onDeleted, close } = props.admin;
      if (!target) return;
      locked.current = true;
      props.deletion.mutate(target.id, {
        onSuccess: () => {
          toast.add({ type: "success", title: a("deleteSuccess", { name }) });
          locked.current = false;
          close();
          onDeleted();
        },
        onError,
      });
      return;
    }
    locked.current = true;
    props.deletion.mutate(undefined, {
      onSuccess: () => {
        toast.add({ type: "success", title: t("success", { name }) });
        router.replace("/customer/pets");
      },
      onError,
    });
  }

  const dialog = (
    <AlertDialog open={open} onOpenChange={(next) => {
      if (busy || locked.current) return;
      if (!next) deletion.reset();
      if (admin) {
        if (!next) admin.close();
      } else {
        setCustomerOpen(next);
      }
    }}>
      {!admin && <AlertDialogTrigger render={
        <Button type="button" variant="outline"
          className="h-auto min-h-11 max-w-full rounded-xl border-destructive/60 text-wrap text-destructive hover:bg-destructive/10 hover:text-destructive sm:max-w-64" />
      }>
        {t("trigger", { name })}
      </AlertDialogTrigger>}
      <AlertDialogContent initialFocus={cancel} finalFocus={admin?.returnFocus}
        className={`${admin ? "" : "customer-shell"} max-h-[90dvh] w-[calc(100%-2rem)] overflow-y-auto rounded-2xl wrap-anywhere`}>
        <AlertDialogHeader>
          <AlertDialogTitle>{t("title", { name })}</AlertDialogTitle>
          <AlertDialogDescription className="leading-6">{admin ? a("deleteDescription", { name }) : t("description", { name })}</AlertDialogDescription>
        </AlertDialogHeader>
        {admin?.target?.ownerName && (
          <p className="text-sm text-muted-foreground">{a("deleteOwner", { name: admin.target.ownerName })}</p>
        )}
        {deletion.isError && <p role="alert" className="text-sm text-destructive">{error}</p>}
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

  if (admin) return dialog;
  return (
    <section className="flex flex-col gap-4 border-t pt-6 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0 space-y-1">
        <h2 className="text-lg font-semibold">{t("heading")}</h2>
        <p className="max-w-prose text-sm leading-6 text-muted-foreground">{t("hint", { name })}</p>
      </div>
      {dialog}
    </section>
  );
}
