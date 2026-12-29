import { ServerPageGuard } from "@/components/auth/server-page-guard";
import { Skeleton } from "@/components/ui/skeleton";
import { CUSTOMER_ROLES } from "@/features/auth/constants/route-roles";
import { VaccinationDetailsPage } from "@/features/vaccinations/components/VaccinationDetailsPage";

export default function Page() {
  return (
    <ServerPageGuard requiredRoles={CUSTOMER_ROLES} fallback={<Skeleton className="h-64 w-full" />}>
      <VaccinationDetailsPage area="customer" />
    </ServerPageGuard>
  );
}
