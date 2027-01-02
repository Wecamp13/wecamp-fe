import { Suspense } from "react";
import { ServerPageGuard } from "@/components/auth/server-page-guard";
import { ADMIN_ROLES } from "@/features/auth/constants/route-roles";
import { AdminClinicAdminsPage } from "@/features/clinics/components/admin/AdminClinicAdminsPage";

async function ClinicAdminsRoute({
  params,
}: {
  params: Promise<{ clinicId: string }>;
}) {
  const { clinicId } = await params;
  return <AdminClinicAdminsPage clinicId={clinicId} />;
}

export default function Page({
  params,
}: {
  params: Promise<{ clinicId: string }>;
}) {
  return (
    <Suspense fallback={null}>
      <ServerPageGuard requiredRoles={ADMIN_ROLES}>
        <ClinicAdminsRoute params={params} />
      </ServerPageGuard>
    </Suspense>
  );
}
