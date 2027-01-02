import { Suspense } from "react";
import { ServerPageGuard } from "@/components/auth/server-page-guard";
import { CLINIC_ADMIN_ROLES } from "@/features/auth/constants/route-roles";
import { NotificationCenter } from "@/features/notifications/components/NotificationCenter";

export default function Page() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse bg-muted" />}>
      <ServerPageGuard requiredRoles={CLINIC_ADMIN_ROLES}>
        <NotificationCenter portal="clinic_admin" />
      </ServerPageGuard>
    </Suspense>
  );
}
