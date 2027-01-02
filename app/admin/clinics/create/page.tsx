import { ServerPageGuard } from "@/components/auth/server-page-guard";
import { ADMIN_ROLES } from "@/features/auth/constants/route-roles";
import { AdminClinicCreatePage } from "@/features/clinics/components/admin/AdminClinicCreatePage";

export default function Page() {
  return (
    <ServerPageGuard requiredRoles={ADMIN_ROLES}>
      <AdminClinicCreatePage />
    </ServerPageGuard>
  );
}
