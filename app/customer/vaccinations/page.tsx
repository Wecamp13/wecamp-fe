import { ServerPageGuard } from "@/components/auth/server-page-guard";
import { CUSTOMER_ROLES } from "@/features/auth/constants/route-roles";
import { VaccinationListPage } from "@/features/vaccinations/components/VaccinationListPage";

export default function Page() {
  return (
    <ServerPageGuard requiredRoles={CUSTOMER_ROLES}>
      <VaccinationListPage area="customer" />
    </ServerPageGuard>
  );
}
