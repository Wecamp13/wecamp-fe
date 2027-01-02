import { Suspense } from "react";
import { ServerPageGuard } from "@/components/auth/server-page-guard";
import { ADMIN_ROLES } from "@/features/auth/constants/route-roles";
import PrescriptionListPage from "@/features/prescriptions/components/PrescriptionListPage";

export default function Page() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse bg-muted" />}>
      <ServerPageGuard requiredRoles={ADMIN_ROLES}>
        <PrescriptionListPage area="admin" />
      </ServerPageGuard>
    </Suspense>
  );
}
