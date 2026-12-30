import { Suspense } from "react";

import ClinicDetailsPage from "@/features/clinics/components/ClinicDetailsPage";
import { ClinicDetailsSkeleton } from "@/features/clinics/components/ClinicDetailsSkeleton";

async function ClinicDetailRoute({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ClinicDetailsPage clinicId={id} />;
}

export default function ClinicDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<ClinicDetailsSkeleton />}>
      <ClinicDetailRoute params={params} />
    </Suspense>
  );
}
