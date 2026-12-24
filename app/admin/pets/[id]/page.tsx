import { Suspense } from "react";
import { AdminPetDetails } from "@/features/pets/components/admin/AdminPetDetails";
import { PetDetailsSkeleton } from "@/features/pets/components/PetDetailsSkeleton";
import { ServerPageGuard } from "@/components/auth/server-page-guard";
import { ADMIN_ROLES } from "@/features/auth/constants/route-roles";

async function PetRoute({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <AdminPetDetails petId={id} />;
}

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<PetDetailsSkeleton />}>
      <ServerPageGuard requiredRoles={ADMIN_ROLES}>
        <PetRoute params={params} />
      </ServerPageGuard>
    </Suspense>
  );
}
