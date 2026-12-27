import { Suspense } from "react";
import { ServerPageGuard } from "@/components/auth/server-page-guard";
import { CUSTOMER_ROLES } from "@/features/auth/constants/route-roles";
import AppointmentMedicalRecordDetail from "@/features/medical-records/components/AppointmentMedicalRecordDetail";

export default function Page() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse bg-muted" />}>
      <ServerPageGuard requiredRoles={CUSTOMER_ROLES}>
        <AppointmentMedicalRecordDetail area="customer" />
      </ServerPageGuard>
    </Suspense>
  );
}