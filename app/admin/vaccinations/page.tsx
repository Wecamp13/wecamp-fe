import { ServerPageGuard } from "@/components/auth/server-page-guard";
import { ADMIN_ROLES } from "@/features/auth/constants/route-roles";
import { VaccinationListPage } from "@/features/vaccinations/components/VaccinationListPage";

export default function Page() {
  return (
    <ServerPageGuard requiredRoles={ADMIN_ROLES}>
      <VaccinationListPage area="admin" />
    </ServerPageGuard>
  );
}
