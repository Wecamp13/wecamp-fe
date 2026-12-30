import { ServerPageGuard } from "@/components/auth/server-page-guard";
import { CLINIC_ADMIN_ROLES } from "@/features/auth/constants/route-roles";
import { DashboardOverview } from "@/features/dashboard/components/DashboardOverview";

export default function ClinicAdminDashboard() {
  return (
    <ServerPageGuard requiredRoles={CLINIC_ADMIN_ROLES}>
      <DashboardOverview scope="assignedClinics" />
    </ServerPageGuard>
  );
}
