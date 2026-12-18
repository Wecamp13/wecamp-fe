"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { ArrowLeft, LoaderCircle } from "lucide-react";
import { useTranslations } from "next-intl";
import { zodResolver } from "@hookform/resolvers/zod";
import { FormProvider, useForm, useWatch } from "react-hook-form";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { ApiError } from "@/lib/errors";
import { usePetDetails } from "../hooks/use-pet-details";
import { AvatarUploadError, useUpdatePet } from "../hooks/use-update-pet";
import { petIdSchema } from "../schemas/pet.schema";
import { changedFields, updatePetSchema, type UpdatePetPayload } from "../schemas/update-pet.schema";
import type { PetFormValues } from "../schemas/create-pet.schema";
import type { PetDetails } from "../types/pet.types";
import { petFormValues } from "../utils/pet-form";
import { petAge } from "../utils/pet-format";
import { PetAccessGuard, PetRequestError } from "./PetAccessGuard";
import { PetField } from "./PetAdditionalFields";
import { PetAvatarUpload } from "./PetAvatarUpload";
import { PetDetailsSkeleton } from "./PetDetailsSkeleton";

function BackToPets() {
  const t = useTranslations("pets.details");
  return <Link className="inline-flex min-h-11 items-center gap-2 text-sm text-primary hover:underline" href="/customer/pets">
    <ArrowLeft aria-hidden className="size-4" />{t("back")}
  </Link>;
}

export function PetEditForm({ petId }: { petId: string }) {
  const t = useTranslations("pets.details");
  const { bfcacheId } = useRouter();
  if (!petIdSchema.safeParse(petId).success) {
    return <><BackToPets /><p role="alert">{t("invalid_id")}</p></>;
  }
  return (
    <PetAccessGuard view="details" fallback={<PetDetailsSkeleton />}>
      {(userId, checking) => (
        <EditQuery key={userId + petId + bfcacheId} userId={userId} petId={petId} checking={checking} />
      )}
    </PetAccessGuard>
  );
}

function EditQuery({ userId, petId, checking }: { userId: string; petId: string; checking: boolean }) {
  const query = usePetDetails(userId, petId);
  if (query.isPending) return <PetDetailsSkeleton />;
  const status = query.error instanceof ApiError ? query.error.statusCode : undefined;
  if (query.isError && (!query.data || (status && [400, 401, 403, 404].includes(status)))) {
    return <><BackToPets /><PetRequestError view="details" error={query.error} retry={() => void query.refetch()} /></>;
  }
  if (!query.data) return null;
  return <Editor userId={userId} petId={petId} pet={query.data} checking={checking} />;
}

function Editor({ userId, petId, pet, checking }: {
  userId: string; petId: string; pet: PetDetails; checking: boolean;
}) {
  const t = useTranslations("pets.edit");
  const labels = useTranslations("pets");
  const router = useRouter();
  // Keep the original snapshot while background reads refresh the query cache.
  const [original] = useState(pet);
  const [initial] = useState(() => petFormValues(original));
  const form = useForm<PetFormValues, unknown, UpdatePetPayload>({
    defaultValues: initial,
    resolver: zodResolver(updatePetSchema(initial)),
  });
  const values = useWatch({ control: form.control, defaultValue: initial });
  const current = { ...initial, ...values };
  const age = petAge(current.date_of_birth, new Date());
  const [file, setFile] = useState<File | null>(null);
  const [removed, setRemoved] = useState(false);
  const [photoError, setPhotoError] = useState<string>();
  const [confirm, setConfirm] = useState(false);
  const saving = useRef(false);
  const { mutation, uploading, resetPhoto } = useUpdatePet(userId, petId);
  const changed = !!file || removed || Object.keys(changedFields(initial, current)).length > 0;
  const busy = form.formState.isSubmitting || mutation.isPending || mutation.isSuccess;
  const status = mutation.error instanceof ApiError ? mutation.error.statusCode : undefined;
  const title = { name: original.name };

  function leave() {
    router.replace("/customer/pets/" + petId);
  }

  function cancel() {
    if (changed) setConfirm(true);
    else leave();
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving.current || busy || checking || !changed || photoError) return;
    saving.current = true;
    try {
      await form.handleSubmit(async (changes) => {
        if (removed) changes.avatar_file_id = null;
        if (!file && !Object.keys(changes).length) return;
        const updated = await mutation.mutateAsync({ changes, file });
        toast.add({ type: "success", title: t("success", { name: updated.name }) });
        leave();
      })(event);
    } catch {
      // The mutation error is displayed below without clearing the draft.
    } finally {
      saving.current = false;
    }
  }

  if (status === 404 || status === 403 || status === 401) {
    return (
      <div className="space-y-4">
        <BackToPets />
        <p role="alert">{status === 404 ? labels("details.not_found") : status === 403 ? t("denied") : labels("sign_in_required")}</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[640px] space-y-5 [overflow-wrap:anywhere]">
      <button type="button" disabled={busy} onClick={cancel}
        className="inline-flex min-h-11 items-center gap-2 rounded-xl text-left text-sm font-medium text-primary hover:underline">
        <ArrowLeft aria-hidden className="size-4 shrink-0" />{t("back", title)}
      </button>
      <FormProvider {...form}>
        <form noValidate onSubmit={submit} aria-busy={busy}
          className="space-y-6 rounded-2xl border bg-card p-5 text-card-foreground sm:p-8">
          <div className="space-y-2">
            <h1 className="text-[2rem] leading-10 font-bold">{t("title", title)}</h1>
            <p className="text-sm leading-5 text-muted-foreground">{t("description")}</p>
          </div>
          <fieldset disabled={busy} className="min-w-0 space-y-5">
            <PetAvatarUpload name={current.name.trim()} file={file} error={photoError}
              original={original} removed={removed}
              onChange={(next, error) => {
                resetPhoto();
                setPhotoError(error);
                if (!error) {
                  setFile(next);
                  setRemoved(false);
                }
              }}
              onRemove={() => {
                resetPhoto();
                setFile(null);
                setPhotoError(undefined);
                setRemoved(true);
              }} />
            <PetField name="name" />
            <div className="grid gap-5 sm:grid-cols-2">
              <div className="space-y-4">
                <PetField name="species" />
                {current.species === "Other" && <PetField name="species_other" />}
              </div>
              <PetField name="breed" />
              <PetField name="gender" />
              <PetField name="color" />
              <div className="space-y-1">
                <PetField name="date_of_birth" />
                {age && <p className="text-sm text-muted-foreground">{labels(`age.${age.unit}`, { count: age.count })}</p>}
              </div>
              <PetField name="weight" unit="kg" />
            </div>
            <PetField name="notes" />
          </fieldset>
          {mutation.isError && (
            <p role="alert" className="text-sm text-destructive">
              {mutation.error instanceof AvatarUploadError ? t("uploadFailed")
                : status === 400 ? t("invalid") : t("failed")}
            </p>
          )}
          <div className="flex flex-wrap justify-between gap-3 border-t pt-5">
            <Button type="button" variant="outline" className="min-h-11 rounded-xl px-5" disabled={busy} onClick={cancel}>
              {labels("create.cancel")}
            </Button>
            <Button type="submit" className="min-h-11 rounded-xl px-5 hover:bg-(--pet-hover)"
              disabled={busy || checking || !changed || !!photoError}>
              {busy && <LoaderCircle aria-hidden className="motion-safe:animate-spin" />}
              <span aria-live="polite">{busy ? labels(uploading ? "create.uploading" : "create.saving") : t("save")}</span>
            </Button>
          </div>
        </form>
      </FormProvider>
      <AlertDialog open={confirm} onOpenChange={setConfirm}>
        <AlertDialogContent className="customer-shell [overflow-wrap:anywhere]">
          <AlertDialogHeader>
            <AlertDialogTitle>{labels("create.discardTitle")}</AlertDialogTitle>
            <AlertDialogDescription>{t("discard", title)}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="min-h-11">{t("continue")}</AlertDialogCancel>
            <AlertDialogAction className="min-h-11" variant="destructive" onClick={leave}>
              {labels("create.discard")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
