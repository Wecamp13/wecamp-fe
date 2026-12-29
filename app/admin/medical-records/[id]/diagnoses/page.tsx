import { Suspense } from "react";
import { ServerPageGuard } from "@/components/auth/server-page-guard";
import { ADMIN_ROLES } from "@/features/auth/constants/route-roles";
import DiagnosisPage from "@/features/diagnoses/components/DiagnosisPage";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default function Page({ params }: PageProps) {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse bg-muted" />}>
      <DiagnosisContent params={params} />
    </Suspense>
  );
}

async function DiagnosisContent({ params }: PageProps) {
  const { id } = await params;

  return (
    <ServerPageGuard requiredRoles={ADMIN_ROLES}>
      <DiagnosisPage
        area="admin"
        context="medical-record"
        medicalRecordId={id}
      />
    </ServerPageGuard>
  );
}
