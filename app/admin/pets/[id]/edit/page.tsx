import { Suspense } from "react";
import { AdminPetEditForm } from "@/features/pets/components/admin/AdminPetEditForm";
import { PetDetailsSkeleton } from "@/features/pets/components/PetDetailsSkeleton";
import { ServerPageGuard } from "@/components/auth/server-page-guard";
import { ADMIN_ROLES } from "@/features/auth/constants/route-roles";

async function EditPetRoute({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <AdminPetEditForm petId={id} />;
}

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<PetDetailsSkeleton />}>
      <ServerPageGuard requiredRoles={ADMIN_ROLES}>
        <EditPetRoute params={params} />
      </ServerPageGuard>
    </Suspense>
  );
}
