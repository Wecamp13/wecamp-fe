import { ServerPageGuard } from "@/components/auth/server-page-guard";
import { ADMIN_ROLES } from "@/features/auth/constants/route-roles";
import { AdminPetListPage } from "@/features/pets/components/admin/AdminPetListPage";

export default function Page() {
  return (
    <ServerPageGuard requiredRoles={ADMIN_ROLES}>
      <AdminPetListPage />
    </ServerPageGuard>
  );
}
