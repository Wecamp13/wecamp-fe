import { ServerPageGuard } from "@/components/auth/server-page-guard";
import { ADMIN_ROLES } from "@/features/auth/constants/route-roles";
import { AdminClinicListPage } from "@/features/clinics/components/admin/AdminClinicListPage";

export default function Page() {
  return (
    <ServerPageGuard requiredRoles={ADMIN_ROLES}>
      <AdminClinicListPage />
    </ServerPageGuard>
  );
}
