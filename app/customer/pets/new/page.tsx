import { ServerPageGuard } from "@/components/auth/server-page-guard";
import { CUSTOMER_ROLES } from "@/features/auth/constants/route-roles";
import { PetRegistrationForm } from "@/features/pets/components/PetRegistrationForm";

export default function NewPetPage() {
  return (
    <ServerPageGuard requiredRoles={CUSTOMER_ROLES}>
      <PetRegistrationForm />
    </ServerPageGuard>
  );
}
