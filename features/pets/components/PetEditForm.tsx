"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { useTranslations } from "next-intl";
import { ApiError } from "@/lib/errors";
import { usePetDetails } from "../hooks/use-pet-details";
import { useUpdatePet } from "../hooks/use-update-pet";
import { petIdSchema } from "../schemas/pet.schema";
import { PetAccessGuard, PetRequestError } from "./PetAccessGuard";
import { PetDetailsSkeleton } from "./PetDetailsSkeleton";
import { PetEditor } from "./PetEditor";

function BackToPets() {
  const t = useTranslations("pets.details");
  return <Link className="inline-flex min-h-11 items-center gap-2 rounded-lg text-sm font-medium text-primary hover:underline" href="/customer/pets">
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
  const router = useRouter();
  const update = useUpdatePet(userId, petId);
  const labels = useTranslations("pets");
  const query = usePetDetails(userId, petId);
  if (query.isPending) return <PetDetailsSkeleton />;
  const status = query.error instanceof ApiError ? query.error.statusCode : undefined;
  if (query.isError && (!query.data || (status && [400, 401, 403, 404].includes(status)))) {
    return <><BackToPets /><PetRequestError view="details" error={query.error} retry={() => void query.refetch()} /></>;
  }
  if (!query.data) return null;
  const error = update.mutation.error;
  if (error instanceof ApiError && [401, 403, 404].includes(error.statusCode)) {
    const message = error.statusCode === 404 ? "details.not_found"
      : error.statusCode === 403 ? "edit.denied" : "sign_in_required";
    return <div className="space-y-4"><BackToPets /><p role="alert">{labels(message)}</p></div>;
  }
  return (
    <PetEditor
      pet={query.data}
      checking={checking}
      update={update}
      leave={() => router.replace("/customer/pets/" + petId)}
    />
  );
}
