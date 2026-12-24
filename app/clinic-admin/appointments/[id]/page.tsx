import { Suspense } from "react";
import { Appointments } from "@/features/appointments/components/Appointments";
import { ServerPageGuard } from "@/components/auth/server-page-guard";
import { CLINIC_ADMIN_ROLES } from "@/features/auth/constants/route-roles";

export default function Page() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse bg-muted" />}>
      <ServerPageGuard requiredRoles={CLINIC_ADMIN_ROLES}>
        <Appointments area="clinic-admin" />
      </ServerPageGuard>
    </Suspense>
  );
}
