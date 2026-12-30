import { Suspense } from "react";

import ClinicServicePage from "@/features/clinics/components/ClinicServicePage";
import { ClinicServiceSkeleton } from "@/features/clinics/components/ClinicServiceSkeleton";

type Props = {
  params: Promise<{ id: string; serviceId: string }>;
};

async function ClinicServiceRoute({ params }: Props) {
  const { id, serviceId } = await params;
  return <ClinicServicePage clinicId={id} serviceId={serviceId} />;
}

export default function ServicePage(props: Props) {
  return (
    <Suspense fallback={<ClinicServiceSkeleton />}>
      <ClinicServiceRoute {...props} />
    </Suspense>
  );
}
