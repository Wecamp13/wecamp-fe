import { ServerPageGuard } from "@/components/auth/server-page-guard";
import { ADMIN_ROLES } from "@/features/auth/constants/route-roles";
import UpdateUserPage from "@/features/users/components/UpdateUserPage";

export default function AdminUserUpdate() {
  return (
    <ServerPageGuard requiredRoles={ADMIN_ROLES}>
      <UpdateUserPage />
    </ServerPageGuard>
  );
}
