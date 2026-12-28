import { ServerPageGuard } from "@/components/auth/server-page-guard";
import { Skeleton } from "@/components/ui/skeleton";
import { ADMIN_ROLES } from "@/features/auth/constants/route-roles";
import { VaccinationDetailsPage } from "@/features/vaccinations/components/VaccinationDetailsPage";

export default function Page() {
  return (
    <ServerPageGuard requiredRoles={ADMIN_ROLES} fallback={<Skeleton className="h-64 w-full" />}>
      <VaccinationDetailsPage area="admin" />
    </ServerPageGuard>
  );
}
