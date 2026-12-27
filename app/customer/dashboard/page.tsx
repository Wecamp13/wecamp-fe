import { ServerPageGuard } from "@/components/auth/server-page-guard";
import { CUSTOMER_ROLES } from "@/features/auth/constants/route-roles";
import { DashboardOverview } from "@/features/dashboard/components/DashboardOverview";

export default function CustomerDashboardPage() {
  return (
    <ServerPageGuard requiredRoles={CUSTOMER_ROLES}>
      <DashboardOverview />
    </ServerPageGuard>
  );
}
