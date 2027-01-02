import { Suspense } from "react";
import { ServerPageGuard } from "@/components/auth/server-page-guard";
import { ADMIN_ROLES } from "@/features/auth/constants/route-roles";
import { AdminClinicEditPage } from "@/features/clinics/components/admin/AdminClinicEditPage";

async function EditClinicRoute({
  params,
}: {
  params: Promise<{ clinicId: string }>;
}) {
  const { clinicId } = await params;
  return <AdminClinicEditPage clinicId={clinicId} />;
}

export default function Page({
  params,
}: {
  params: Promise<{ clinicId: string }>;
}) {
  return (
    <Suspense fallback={null}>
      <ServerPageGuard requiredRoles={ADMIN_ROLES}>
        <EditClinicRoute params={params} />
      </ServerPageGuard>
    </Suspense>
  );
}
