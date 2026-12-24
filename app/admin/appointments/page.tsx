import { Suspense } from "react";
import { Appointments } from "@/features/appointments/components/Appointments";
import { ServerPageGuard } from "@/components/auth/server-page-guard";
import { ADMIN_ROLES } from "@/features/auth/constants/route-roles";

export default function Page() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse bg-muted" />}>
      <ServerPageGuard requiredRoles={ADMIN_ROLES}>
        <Appointments area="admin" />
      </ServerPageGuard>
    </Suspense>
  );
}
