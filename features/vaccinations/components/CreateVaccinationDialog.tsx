"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useTimeZone, useTranslations } from "next-intl";
import { Syringe } from "lucide-react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { PetAvatar } from "@/features/pets/components/PetAvatar";
import type { AdminPetProfile } from "@/features/pets/schemas/pet.schema";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { toast } from "@/components/ui/toast";
import { ApiError } from "@/lib/errors";
import { useCreateVaccination } from "../hooks/use-create-vaccination";
import { vaccinationHref } from "../hooks/use-vaccination-list-state";
import { defaults } from "../schemas/vaccination-filter.schema";
import { createVaccinationSchema, emptyVaccination, type CreateVaccinationPayload } from "../schemas/create-vaccination.schema";
import { VaccinationForm } from "./VaccinationForm";
import { AdminPetPicker } from "./AdminPetPicker";

type PetSelection = {
  pet: Pick<AdminPetProfile, "name" | "id" | "avatar_url" | "date_of_birth">;
  identity: string;
};

type Props = { userId: string } & (PetSelection | { pet?: never; identity?: never });

export function CreateVaccinationDialog(props: Props) {
  const { userId } = props;
  const t = useTranslations("vaccinations");
  const timeZone = useTimeZone() ?? "Asia/Ho_Chi_Minh";
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<PetSelection>();
  const pet = props.pet ?? selected?.pet;
  const [confirm, setConfirm] = useState<"close" | "change">();
  const saving = useRef(false);
  const mutation = useCreateVaccination("admin", userId, pet?.id ?? "");
  const form = useForm({
    defaultValues: emptyVaccination,
    resolver: zodResolver(createVaccinationSchema(pet?.date_of_birth ?? null, timeZone)),
  });
  const status = mutation.error instanceof ApiError ? mutation.error.statusCode : 0;
  const errors: Record<number, string> = {
    400: t("create.invalid"), 401: t("expired"), 403: t("create.forbidden"),
    404: t("create.missing"), 409: t("create.duplicate"),
  };

  function reset(action: "close" | "change") {
    setConfirm(undefined);
    setSelected(undefined);
    if (action === "close") setOpen(false);
    form.reset();
    mutation.reset();
  }

  function requestReset(action: "close" | "change") {
    if (saving.current) return;
    const draft = form.getValues();
    if (pet && Object.values(draft).some(Boolean)) setConfirm(action);
    else reset(action);
  }

  async function save(payload: CreateVaccinationPayload) {
    if (!pet || saving.current) return;
    saving.current = true;
    try {
      await mutation.mutateAsync(payload);
    } catch {
      // The mutation exposes the error to the form and keeps the draft intact.
      return;
    } finally {
      saving.current = false;
    }
    reset("close");
    toast.add({
      type: "success", title: t("create.success", { name: pet.name }),
      description: (
        <Link className="underline underline-offset-4" href={vaccinationHref("admin", { ...defaults, pet_id: pet.id })}>
          {t("create.view")}
        </Link>
      ),
    });
  }

  return (
    <Dialog open={open} onOpenChange={next => next ? setOpen(true) : requestReset("close")}>
      <DialogTrigger render={<Button type="button" className="min-h-11" />}>
        <Syringe aria-hidden />{t("create.title")}
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl sm:p-6" showCloseButton={!mutation.isPending}>
        <DialogTitle className="pr-8">{t("create.title")}</DialogTitle>
        {!pet ? (
          <>
            <DialogDescription>{t("create.choosePet")}</DialogDescription>
            {open && <AdminPetPicker userId={userId} onSelect={(pet, identity) => setSelected({ pet, identity })} />}
          </>
        ) : (
          <>
            <div className="flex min-w-0 flex-wrap items-center gap-3 rounded-xl bg-muted p-3 [--pet-lavender:var(--secondary)]">
              <PetAvatar pet={pet} />
              <DialogDescription className="min-w-0 flex-[1_1_9rem] wrap-anywhere">
                <strong className="block text-base text-foreground">{pet.name}</strong>
                {props.identity ?? selected?.identity}
              </DialogDescription>
              {!props.pet && (
                <Button type="button" variant="outline" className="min-h-11" disabled={mutation.isPending}
                  onClick={() => requestReset("change")}>{t("create.changePet")}</Button>
              )}
            </div>
            <VaccinationForm key={pet.id} form={form} userId={userId} petId={pet.id} onSave={save}
              onCancel={() => requestReset("close")} pending={mutation.isPending}
              error={mutation.isError ? errors[status] || t("create.failed") : undefined} />
          </>
        )}
        {pet && <AlertDialog open={!!confirm} onOpenChange={next => { if (!next) setConfirm(undefined); }}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{t("create.discardTitle")}</AlertDialogTitle>
              <AlertDialogDescription>{t("create.discardText", { name: pet.name })}</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>{t("create.continue")}</AlertDialogCancel>
              <AlertDialogAction variant="destructive" onClick={() => confirm && reset(confirm)}>
                {t("create.discard")}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>}
      </DialogContent>
    </Dialog>
  );
}
