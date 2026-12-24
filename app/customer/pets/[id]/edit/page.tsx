import { ServerPageGuard } from "@/components/auth/server-page-guard";
import { CUSTOMER_ROLES } from "@/features/auth/constants/route-roles";
import { PetEditForm } from "@/features/pets/components/PetEditForm";

export default async function EditPetPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <ServerPageGuard requiredRoles={CUSTOMER_ROLES}>
      <PetEditForm petId={id} />
    </ServerPageGuard>
  );
}
