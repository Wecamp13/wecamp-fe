import { ServerPageGuard } from "@/components/auth/server-page-guard";
import { CLINIC_ADMIN_ROLES } from "@/features/auth/constants/route-roles";

export default function ClinicAdminDashboard() {
  return (
    <ServerPageGuard requiredRoles={CLINIC_ADMIN_ROLES}>
      <div>ClinicAdminDashboard</div>
    </ServerPageGuard>
  );
}
