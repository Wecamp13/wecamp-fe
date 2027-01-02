"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useTimeZone, useTranslations } from "next-intl";
import { Plus, Syringe } from "lucide-react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { PetAvatar } from "@/features/pets/components/PetAvatar";
import type { PetDetails } from "@/features/pets/types/pet.types";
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
import { createVaccinationSchema, emptyVaccination, type CreatedVaccination, type CreateVaccinationPayload } from "../schemas/create-vaccination.schema";
import { VaccinationForm } from "./VaccinationForm";
import type { ClinicSelection } from "../hooks/use-clinic-appointments";
import { ClinicAppointmentPicker } from "./ClinicAppointmentPicker";
import { AdminPetPicker } from "./AdminPetPicker";

type PetSelection = {
  pet: Pick<PetDetails, "name" | "id" | "avatar_url" | "date_of_birth">;
  identity: string;
};

type Props = { userId: string } & (
  | ({ area?: "admin" } & (PetSelection | { pet?: never; identity?: never }))
  | (ClinicSelection & { area: "clinic-admin" })
  | { area: "clinic-admin"; preferredClinicId?: string; pet?: never; identity?: never }
  | (PetSelection & {
      area: "customer";
      open: boolean;
      onOpenChange: (open: boolean) => void;
      checking: boolean;
      onCreated: () => void;
    })
);

export function CreateVaccinationDialog(props: Props) {
  const { userId, area = "admin" } = props;
  const customer = props.area === "customer";
  const clinic = props.area === "clinic-admin";
  const [visit, setVisit] = useState<ClinicSelection>();
  const context = clinic && props.pet ? props : visit;
  const t = useTranslations("vaccinations");
  const timeZone = useTimeZone() ?? "Asia/Ho_Chi_Minh";
  const [localOpen, setLocalOpen] = useState(false);
  const open = customer ? props.open : localOpen;
  const setOpen = customer ? props.onOpenChange : setLocalOpen;
  const title = t(customer ? "create.customerTitle" : clinic ? "create.clinicTitle" : "create.title");
  const [selected, setSelected] = useState<PetSelection>();
  const pet = props.pet ?? visit?.pet ?? selected?.pet;
  const [confirm, setConfirm] = useState<"close" | "change">();
  const saving = useRef(false);
  const mutation = useCreateVaccination(area, userId, pet?.id ?? "");
  const form = useForm({
    defaultValues: emptyVaccination,
    resolver: zodResolver(createVaccinationSchema(pet?.date_of_birth ?? null, timeZone, area, context?.recordId)),
  });
  const status = mutation.error instanceof ApiError ? mutation.error.statusCode : 0;
  const errors: Record<number, string> = {
    400: t(customer ? "create.customerInvalid" : "create.invalid"), 401: t("expired"),
    403: t(clinic ? "create.clinicForbidden" : "create.forbidden"), 404: t(customer ? "create.customerMissing" : "create.missing"),
    409: t("create.duplicate"),
  };

  function reset(action: "close" | "change") {
    setConfirm(undefined);
    setSelected(undefined);
    setVisit(undefined);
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

  function handleCreated(record: CreatedVaccination) {
    if (!pet) return;
    if (clinic && record.recorded_by_clinic_id !== context?.clinicId) {
      form.setError("root", { message: t("create.failed") });
      return;
    }
    reset("close");
    if (customer) props.onCreated();
    toast.add({
      type: "success", title: t(customer ? "create.customerSuccess" : "create.success", { name: pet.name }),
      description: (
        <Link className="underline underline-offset-4"
          href={vaccinationHref(area, { ...defaults, pet_id: pet.id, clinic_id: context?.clinicId })}>
          {t("create.view")}
        </Link>
      ),
    });
  }

  async function save(payload: CreateVaccinationPayload) {
    if (!pet || saving.current || (customer && props.checking)) return;
    saving.current = true;
    try {
      // Per-call callbacks stop when a change of account or pet unmounts this dialog.
      await mutation.mutateAsync(payload, { onSuccess: handleCreated });
    } catch {
      // The mutation exposes the error to the form and keeps the draft intact.
    } finally {
      saving.current = false;
    }
  }

  return (
    <Dialog open={open} onOpenChange={next => next ? setOpen(true) : requestReset("close")}>
      <DialogTrigger render={<Button type="button" className="min-h-11" />}>
        {customer ? <Plus aria-hidden /> : <Syringe aria-hidden />}{title}
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl sm:p-6" showCloseButton={!mutation.isPending}>
        <DialogTitle className="pr-8">{title}</DialogTitle>
        {!pet ? (
          <>
            <DialogDescription>{t(clinic ? "create.chooseVisit" : "create.choosePet")}</DialogDescription>
            {open && (clinic ? (
              <ClinicAppointmentPicker userId={userId} onSelect={setVisit}
                preferredClinicId={"preferredClinicId" in props ? props.preferredClinicId : undefined} />
            ) : (
              <AdminPetPicker userId={userId} onSelect={(pet, identity) => setSelected({ pet, identity })} />
            ))}
          </>
        ) : (
          <>
            <div className="flex min-w-0 flex-wrap items-center gap-3 rounded-xl bg-muted p-3 [--pet-lavender:var(--secondary)]">
              <PetAvatar pet={pet} />
              <DialogDescription className="min-w-0 flex-[1_1_9rem] wrap-anywhere">
                <strong className="block text-base text-foreground">{pet.name}</strong>
                {props.identity ?? visit?.identity ?? selected?.identity}
              </DialogDescription>
              {!props.pet && (
                <Button type="button" variant="outline" className="min-h-11" disabled={mutation.isPending}
                  onClick={() => requestReset("change")}>{t(clinic ? "create.changeVisit" : "create.changePet")}</Button>
              )}
            </div>
            <VaccinationForm key={pet.id} form={form} userId={userId} petId={pet.id} onSave={save}
              area={area} checking={customer && props.checking}
              onCancel={() => requestReset("close")} pending={mutation.isPending}
              error={mutation.isError ? errors[status] || t("create.failed") : form.formState.errors.root?.message} />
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
