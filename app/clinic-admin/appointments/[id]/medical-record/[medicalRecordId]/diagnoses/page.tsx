import { Suspense } from "react";
import { ServerPageGuard } from "@/components/auth/server-page-guard";
import { CLINIC_ADMIN_ROLES } from "@/features/auth/constants/route-roles";
import DiagnosisPage from "@/features/diagnoses/components/DiagnosisPage";

type PageProps = {
  params: Promise<{ id: string; medicalRecordId: string }>;
};

export default function Page({ params }: PageProps) {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse bg-muted" />}>
      <DiagnosisContent params={params} />
    </Suspense>
  );
}

async function DiagnosisContent({ params }: PageProps) {
  const { id, medicalRecordId } = await params;

  return (
    <ServerPageGuard requiredRoles={CLINIC_ADMIN_ROLES}>
      <DiagnosisPage
        area="clinic-admin"
        context="appointment"
        appointmentId={id}
        medicalRecordId={medicalRecordId}
      />
    </ServerPageGuard>
  );
}
