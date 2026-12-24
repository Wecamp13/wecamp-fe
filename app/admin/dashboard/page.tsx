import { ServerPageGuard } from "@/components/auth/server-page-guard";
import { ADMIN_ROLES } from "@/features/auth/constants/route-roles";

export default function DashboardPage() {
  return (
    <ServerPageGuard requiredRoles={ADMIN_ROLES}>
      <div>DashboardPage</div>
    </ServerPageGuard>
  );
}
