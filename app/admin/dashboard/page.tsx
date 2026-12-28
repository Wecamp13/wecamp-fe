import { ServerPageGuard } from "@/components/auth/server-page-guard";
import { ADMIN_ROLES } from "@/features/auth/constants/route-roles";
import { DashboardOverview } from "@/features/dashboard/components/DashboardOverview";

export default function DashboardPage() {
  return (
    <ServerPageGuard requiredRoles={ADMIN_ROLES}>
      <DashboardOverview includePopularServices />
    </ServerPageGuard>
  );
}
