import { Suspense } from "react";
import { ServerPageGuard } from "@/components/auth/server-page-guard";
import { CLINIC_ADMIN_ROLES } from "@/features/auth/constants/route-roles";
import MedicalRecordListPage from "@/features/medical-records/components/MedicalRecordListPage";

export default function Page() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse bg-muted" />}>
      <ServerPageGuard requiredRoles={CLINIC_ADMIN_ROLES}>
        <MedicalRecordListPage area="clinic-admin" />
      </ServerPageGuard>
    </Suspense>
  );
}
