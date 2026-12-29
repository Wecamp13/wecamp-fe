import { useRef, useState } from "react";
import { Pencil } from "lucide-react";
import { useTimeZone, useTranslations } from "next-intl";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { toast } from "@/components/ui/toast";
import { ApiError } from "@/lib/errors";
import { useUpdateVaccination } from "../hooks/use-update-vaccination";
import { emptyVaccination, vaccinationFieldsSchema, type VaccinationFields } from "../schemas/create-vaccination.schema";
import { editDefaults, siteIsLocked, vaccinationChanges } from "../schemas/update-vaccination.schema";
import type { VaccinationDetails, VaccinationScope } from "../types/vaccination.types";
import { VaccinationForm } from "./VaccinationForm";

export function EditVaccinationDialog({ userId, scope, record, disabled, reload }: {
  userId: string;
  scope: Exclude<VaccinationScope, "mine">;
  record: VaccinationDetails;
  disabled: boolean;
  reload: () => void;
}) {
  const t = useTranslations("vaccinations");
  const timeZone = useTimeZone() ?? "Asia/Ho_Chi_Minh";
  const mutation = useUpdateVaccination(userId, scope);
  const saving = useRef(false);
  const [original, setOriginal] = useState<VaccinationDetails>();
  const [confirm, setConfirm] = useState<"close" | "reload">();
  const form = useForm({
    defaultValues: editDefaults(record),
    resolver: zodResolver(vaccinationFieldsSchema(null, timeZone)),
  });
  const fields = useWatch({ control: form.control });
  const changed = original && Object.keys(vaccinationChanges(original, { ...emptyVaccination, ...fields })).length > 0;
  const status = mutation.error instanceof ApiError ? mutation.error.statusCode : 0;
  const blocked = status === 403 || status === 404;
  const messages: Record<number, string> = {
    400: t("edit.invalid"), 401: t("expired"), 403: t("edit.forbidden"),
    404: t("details.notFound"), 409: t("edit.conflict"),
  };
  const serverMessage = mutation.error instanceof ApiError && (status === 400 || status === 409)
    ? mutation.error.serverMessage : undefined;

  function close(refresh: boolean) {
    setConfirm(undefined);
    setOriginal(undefined);
    mutation.reset();
    if (refresh) reload();
  }

  function requestClose(refresh = false) {
    if (saving.current) return;
    if (changed) setConfirm(refresh || blocked ? "reload" : "close");
    else close(refresh || blocked);
  }

  async function save(values: VaccinationFields) {
    if (!original || !record.can_edit || disabled || blocked || saving.current) return;
    const changes = vaccinationChanges(original, values);
    if (!Object.keys(changes).length) return;
    saving.current = true;
    try {
      await mutation.mutateAsync({ record: original, changes }, {
        onSuccess: () => {
          setOriginal(undefined);
          toast.add({ type: "success", title: t("edit.success", { name: original.pet.name }) });
        },
      });
    } catch {
      // Leave the original snapshot and draft intact for correction or retry.
    } finally {
      saving.current = false;
    }
  }

  return (
    <Dialog open={!!original} onOpenChange={open => {
      if (!open) return requestClose();
      mutation.reset();
      form.reset(editDefaults(record));
      setOriginal(record);
    }}>
      <DialogTrigger render={<Button type="button" disabled={disabled} className="min-h-11" />}>
        <Pencil aria-hidden />{t("edit.action")}
      </DialogTrigger>
      {original && <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl sm:p-6" showCloseButton={!mutation.isPending}>
        <DialogTitle className="pr-8">{t("edit.title", { name: original.pet.name })}</DialogTitle>
        <DialogDescription className="wrap-anywhere">
          {original.vaccine_name} · {t(original.source)}
        </DialogDescription>
        <VaccinationForm form={form} userId={userId} petId={original.pet.id}
          area={scope === "all" ? "admin" : "clinic-admin"}
          edit={{ siteLocked: siteIsLocked(original), unchanged: !changed }}
          checking={disabled || blocked} pending={mutation.isPending}
          onCancel={() => requestClose()} onSave={save}
          error={mutation.isError ? serverMessage || messages[status] || t("edit.failed") : undefined} />
        {(blocked || status === 409) && (
          <Button type="button" variant="outline" onClick={() => requestClose(true)}>{t("edit.reload")}</Button>
        )}
        <AlertDialog open={!!confirm} onOpenChange={open => { if (!open) setConfirm(undefined); }}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{t("create.discardTitle")}</AlertDialogTitle>
              <AlertDialogDescription>{t("create.discardText", { name: original.pet.name })}</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>{t("create.continue")}</AlertDialogCancel>
              <AlertDialogAction variant="destructive" onClick={() => close(confirm === "reload")}>
                {t("create.discard")}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </DialogContent>}
    </Dialog>
  );
}
