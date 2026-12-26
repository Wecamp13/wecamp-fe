import { Suspense } from "react";
import { ServerPageGuard } from "@/components/auth/server-page-guard";
import { CLINIC_ADMIN_ROLES } from "@/features/auth/constants/route-roles";
import { ClinicAdminClinicEditPage } from "@/features/clinics/components/clinic-admin/ClinicAdminClinicEditPage";

async function EditClinicRoute({
  params,
}: {
  params: Promise<{ clinicId: string }>;
}) {
  const { clinicId } = await params;
  return <ClinicAdminClinicEditPage clinicId={clinicId} />;
}

export default function Page({
  params,
}: {
  params: Promise<{ clinicId: string }>;
}) {
  return (
    <Suspense fallback={null}>
      <ServerPageGuard requiredRoles={CLINIC_ADMIN_ROLES}>
        <EditClinicRoute params={params} />
      </ServerPageGuard>
    </Suspense>
  );
}
