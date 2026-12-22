import { Suspense } from "react";
import { AdminPetEditForm } from "@/features/pets/components/admin/AdminPetEditForm";
import { PetDetailsSkeleton } from "@/features/pets/components/PetDetailsSkeleton";

async function EditPetRoute({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <AdminPetEditForm petId={id} />;
}

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<PetDetailsSkeleton />}>
      <EditPetRoute params={params} />
    </Suspense>
  );
}
