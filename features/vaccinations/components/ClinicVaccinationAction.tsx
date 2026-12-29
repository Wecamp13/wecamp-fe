import type { ProfileIdentity } from "@/features/profile/api/profile.api";
import { type ClinicRecord, useClinicSelection } from "../hooks/use-clinic-appointments";
import { CreateVaccinationDialog } from "./CreateVaccinationDialog";

export function ClinicVaccinationAction({ profile, record }: { profile?: ProfileIdentity; record: ClinicRecord }) {
  const selectionFor = useClinicSelection();
  if (!profile?.id || !profile.roles.includes("CLINIC_ADMIN")) return null;
  const selection = selectionFor(record);
  if (!selection) return null;
  return (
    <CreateVaccinationDialog
      key={[profile.id, record.id, record.pet_id, record.clinic_id].join(":")}
      area="clinic-admin" userId={profile.id} {...selection}
    />
  );
}
