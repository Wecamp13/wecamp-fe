import { ServerPageGuard } from "@/components/auth/server-page-guard";
import { ADMIN_ROLES } from "@/features/auth/constants/route-roles";
import UserListPage from "@/features/users/components/UserListPage";

export default function AdminUsers() {
  return (
    <ServerPageGuard requiredRoles={ADMIN_ROLES}>
      <UserListPage />
    </ServerPageGuard>
  );
}
