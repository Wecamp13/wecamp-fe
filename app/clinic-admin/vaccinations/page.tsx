import { ServerPageGuard } from "@/components/auth/server-page-guard";
import { CLINIC_ADMIN_ROLES } from "@/features/auth/constants/route-roles";
import { VaccinationListPage } from "@/features/vaccinations/components/VaccinationListPage";

export default function Page() {
  return (
    <ServerPageGuard requiredRoles={CLINIC_ADMIN_ROLES}>
      <VaccinationListPage area="clinic-admin" />
    </ServerPageGuard>
  );
}
