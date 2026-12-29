import { Suspense } from "react";
import { ServerPageGuard } from "@/components/auth/server-page-guard";
import { CUSTOMER_ROLES } from "@/features/auth/constants/route-roles";
import { NotificationDetails } from "@/features/notifications/components/NotificationDetails";

export default function Page() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse bg-muted" />}>
      <ServerPageGuard requiredRoles={CUSTOMER_ROLES}>
        <NotificationDetails portal="customer" />
      </ServerPageGuard>
    </Suspense>
  );
}
