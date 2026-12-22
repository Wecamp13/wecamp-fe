import { Suspense } from "react";
import { Appointments } from "@/features/appointments/components/Appointments";

export default function Page() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse bg-muted" />}>
      <Appointments area="clinic-admin" />
    </Suspense>
  );
}
