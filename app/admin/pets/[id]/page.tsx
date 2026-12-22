import { Suspense } from "react";
import { AdminPetDetails } from "@/features/pets/components/admin/AdminPetDetails";
import { PetDetailsSkeleton } from "@/features/pets/components/PetDetailsSkeleton";

async function PetRoute({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <AdminPetDetails petId={id} />;
}

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<PetDetailsSkeleton />}>
      <PetRoute params={params} />
    </Suspense>
  );
}
