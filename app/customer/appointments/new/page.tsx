import { AppointmentForm } from "@/features/appointments/components/AppointmentForm";
import { Suspense } from "react";

type Props = {
  searchParams: Promise<{ clinic_id?: string | string[] }>;
};

export default function NewAppointmentPage(props: Props) {
  return (
    <Suspense
      fallback={
        <div
          aria-busy="true"
          className="mx-auto h-80 max-w-2xl animate-pulse rounded-xl bg-muted"
        />
      }
    >
      <BookingWithClinic {...props} />
    </Suspense>
  );
}

async function BookingWithClinic({ searchParams }: Props) {
  const { clinic_id } = await searchParams;
  const clinic = typeof clinic_id === "string" ? clinic_id : "";
  return <AppointmentForm key={clinic} initialClinic={clinic} />;
}
