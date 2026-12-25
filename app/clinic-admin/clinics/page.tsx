import { ServerPageGuard } from "@/components/auth/server-page-guard";
import { CLINIC_ADMIN_ROLES } from "@/features/auth/constants/route-roles";
import { ClinicAdminClinicListPage } from "@/features/clinics/components/clinic-admin/ClinicAdminClinicListPage";

export default function Page() {
  return (
    <ServerPageGuard requiredRoles={CLINIC_ADMIN_ROLES}>
      <ClinicAdminClinicListPage />
    </ServerPageGuard>
  );
}
