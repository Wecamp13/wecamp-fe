"use client";

import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { ArrowLeft, LoaderCircle } from "lucide-react";
import { FormProvider, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { ApiError } from "@/lib/errors";
import { VisitRequestNotice } from "@/features/appointments/components/VisitRequestNotice";
import { parseVisitRequestPath, visitRequestPath } from "@/features/appointments/utils/visit-request-path";
import { useCreatePet } from "../hooks/use-create-pet";
import { createPetSchema, type PetFormValues, type CreatePetPayload } from "../schemas/create-pet.schema";
import { PetAvatarUpload } from "./PetAvatarUpload";
import { PetAdditionalFields, PetField } from "./PetAdditionalFields";
import { PetCustomer } from "./PetCustomer";

export function PetRegistrationForm() {
  const { bfcacheId } = useRouter();
  const t = useTranslations("pets.create");
  return (
    <PetCustomer fallback={<p role="status">{t("checking")}</p>}>
      {(id, checking) => <Registration key={id + bfcacheId} userId={id} checking={checking} />}
    </PetCustomer>
  );
}

function Registration({ userId, checking }: { userId: string; checking: boolean }) {
  const t = useTranslations("pets.create");
  const router = useRouter();
  const request = parseVisitRequestPath(useSearchParams().get("next"));
  const form = useForm<PetFormValues, unknown, CreatePetPayload>({
    resolver: zodResolver(createPetSchema),
    defaultValues: {
      name: "", species_other: "", gender: "", breed: "", date_of_birth: "", weight: "", color: "", notes: "",
    },
  });
  const [name, species] = useWatch({ control: form.control, name: ["name", "species"] });
  const [file, setFile] = useState<File | null>(null);
  const [photoError, setPhotoError] = useState<string>();
  const [confirm, setConfirm] = useState(false);
  const { mutation, uploading, resetUpload } = useCreatePet(userId);
  const saving = useRef(false);
  const busy = checking || form.formState.isSubmitting || mutation.isPending || mutation.isSuccess;
  const dirty = form.formState.isDirty || !!file;
  const status = mutation.error instanceof ApiError ? mutation.error.statusCode : undefined;
  const error = status === 401 ? "expired" : status === 403 ? "denied"
    : uploading ? "uploadFailed" : status === 400 ? "invalid" : "failed";

  // Someone who came from a visit request goes back to it.
  function returnPath(petId?: string) {
    return request ? visitRequestPath(request.clinicId, request.serviceId, petId) : "/customer/pets";
  }

  function leave() {
    router.replace(returnPath());
  }

  function cancel() {
    if (dirty) setConfirm(true);
    else leave();
  }

  const validate = form.handleSubmit(async (values) => {
    try {
      const pet = await mutation.mutateAsync({ values, file });
      toast.add({ title: t("success", { name: pet.name }), type: "success" });
      router.replace(returnPath(pet.id));
    } catch {
      // Keep the draft and show the mutation error next to the save action.
    }
  }, (errors) => {
    if (errors.weight || errors.date_of_birth || errors.gender) {
      const section = document.getElementById("weight")?.closest("details");
      if (section) section.open = true;
    }
  });

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving.current || busy || photoError) return;
    saving.current = true;
    try {
      await validate(event);
    } finally {
      saving.current = false;
    }
  }

  return (
    <div className="mx-auto max-w-[600px] space-y-5">
      <Link
        href={returnPath()}
        className="inline-flex min-h-11 items-center gap-2 rounded-lg text-sm font-medium text-primary hover:underline"
      >
        <ArrowLeft aria-hidden className="size-4" />{t(request ? "backToRequest" : "back")}
      </Link>
      <VisitRequestNotice />
      <FormProvider {...form}>
        <form onSubmit={submit} noValidate aria-busy={busy}
          className="space-y-6 rounded-2xl border bg-card p-5 text-card-foreground sm:p-8">
          <div className="space-y-2">
            <h1 className="text-xl font-bold text-primary sm:text-2xl">{t("title")}</h1>
            <p className="mt-1 text-sm text-muted-foreground">{t("description")}</p>
          </div>
          <fieldset disabled={busy} className="min-w-0 space-y-5">
            <PetAvatarUpload name={name.trim()} file={file} error={photoError}
              onChange={(next, issue) => {
                setFile(next);
                setPhotoError(issue);
                resetUpload();
              }} />
            <PetField name="name" />
            <PetField name="species" />
            {species === "Other" && <PetField name="species_other" />}
            <PetAdditionalFields />
          </fieldset>
          {mutation.isError && <p role="alert" className="text-sm text-destructive">{t(error)}</p>}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-5">
            <Button type="button" variant="ghost" disabled={busy} onClick={cancel}
              className="min-h-11 rounded-xl text-primary">{t("cancel")}</Button>
            <Button type="submit" disabled={busy || !!photoError}
              className="min-h-11 rounded-xl px-5 hover:bg-(--pet-hover)">
              {busy && <LoaderCircle aria-hidden className="motion-safe:animate-spin" />}
              <span aria-live="polite">{mutation.isPending ? t(uploading ? "uploading" : "saving") : t("save")}</span>
            </Button>
          </div>
        </form>
      </FormProvider>
      <AlertDialog open={confirm} onOpenChange={setConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("discardTitle")}</AlertDialogTitle>
            <AlertDialogDescription>{t("discardDescription")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="min-h-11">{t("continue")}</AlertDialogCancel>
            <AlertDialogAction variant="destructive" className="min-h-11" onClick={leave}>
              {t("discard")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
