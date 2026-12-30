"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { ApiError } from "@/lib/errors";
import { useAdminPetDetails } from "../../hooks/use-admin-pet-details";
import { adminPetListSuffix } from "../../hooks/use-admin-pet-list-state";
import { useUpdateAdminPet } from "../../hooks/use-update-admin-pet";
import { petIdSchema } from "../../schemas/pet.schema";
import { PetEditor } from "../PetEditor";
import { PetDetailsSkeleton } from "../PetDetailsSkeleton";
import { AdminPetAccessGuard, AdminPetError } from "./AdminPetAccessGuard";
import { AdminPetOwnerInfo } from "./AdminPetOwnerInfo";

function BackToList() {
  const t = useTranslations("pets.admin");
  const suffix = adminPetListSuffix(useSearchParams().toString());
  return (
    <Link
      href={"/admin/pets" + suffix}
      className="inline-flex min-h-11 items-center gap-2 rounded-lg text-sm font-medium text-primary hover:underline"
    >
      <ArrowLeft aria-hidden className="size-4" />
      {t("back")}
    </Link>
  );
}

export function AdminPetEditForm({ petId }: { petId: string }) {
  const t = useTranslations("pets.details");
  const { bfcacheId } = useRouter();
  const id = petIdSchema.safeParse(petId.toLowerCase());
  return (
    <AdminPetAccessGuard>
      {(userId, checking) => id.success ? (
        <EditQuery key={userId + ":" + id.data + ":" + bfcacheId}
          userId={userId} petId={id.data} checking={checking} />
      ) : <div><BackToList /><p role="alert">{t("invalid_id")}</p></div>}
    </AdminPetAccessGuard>
  );
}

function EditQuery({ userId, petId, checking }: { userId: string; petId: string; checking: boolean }) {
  const router = useRouter();
  const suffix = adminPetListSuffix(useSearchParams().toString());
  const query = useAdminPetDetails(userId, petId, checking);
  const update = useUpdateAdminPet(userId, petId);
  const saveError = update.mutation.error;
  const readStatus = query.error instanceof ApiError ? query.error.statusCode : undefined;

  if (query.isPending) return <PetDetailsSkeleton />;
  if (query.isError && (!query.data || (readStatus && [400, 401, 403, 404].includes(readStatus)))) {
    return (
      <div>
        <BackToList />
        <AdminPetError view="details" error={query.error} retry={() => void query.refetch()} />
      </div>
    );
  }
  if (saveError instanceof ApiError && [401, 403, 404].includes(saveError.statusCode)) {
    return (
      <div>
        <BackToList />
        <AdminPetError view="details" error={saveError} retry={update.mutation.reset} />
      </div>
    );
  }
  if (!query.data) return null;
  const { owner } = query.data;
  return (
    <PetEditor
      admin
      pet={query.data}
      checking={checking}
      update={update}
      sidebar={owner && <AdminPetOwnerInfo owner={owner} />}
      leave={() => router.replace(`/admin/pets/${petId}${suffix}`)}
    />
  );
}
