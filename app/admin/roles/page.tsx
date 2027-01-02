import { ServerPageGuard } from "@/components/auth/server-page-guard";
import { ADMIN_ROLES } from "@/features/auth/constants/route-roles";
import RoleListPage from "@/features/roles/components/RoleListPage";

export default function AdminRoles() {
  return (
    <ServerPageGuard requiredRoles={ADMIN_ROLES}>
      <RoleListPage />
    </ServerPageGuard>
  );
}
