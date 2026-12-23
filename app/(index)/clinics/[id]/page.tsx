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
    <Suspense
      fallback={
        <section className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
          <ClinicDetailsSkeleton />
        </section>
      }
    >
      <ClinicDetailRoute params={params} />
    </Suspense>
  );
}
