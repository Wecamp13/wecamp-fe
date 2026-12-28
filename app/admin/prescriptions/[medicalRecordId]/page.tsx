import { Suspense } from "react";
import { ServerPageGuard } from "@/components/auth/server-page-guard";
import { ADMIN_ROLES } from "@/features/auth/constants/route-roles";
import PrescriptionDetailPage from "@/features/prescriptions/components/PrescriptionDetailPage";

export default function Page() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse bg-muted" />}>
      <ServerPageGuard requiredRoles={ADMIN_ROLES}>
        <PrescriptionDetailPage area="admin" />
      </ServerPageGuard>
    </Suspense>
  );
}
