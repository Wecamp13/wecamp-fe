import { ServerPageGuard } from "@/components/auth/server-page-guard";
import { ADMIN_ROLES } from "@/features/auth/constants/route-roles";
import CreateUserPage from "@/features/users/components/CreateUserPage";

export default function AdminUsersCreate() {
  return (
    <ServerPageGuard requiredRoles={ADMIN_ROLES}>
      <CreateUserPage />
    </ServerPageGuard>
  );
}
