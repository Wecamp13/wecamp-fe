"use client";

import { useAuthStore } from "@/stores/use-auth-store";
import { PrescriptionView } from "./PrescriptionView";

// The prescription section of the medical record pages. It reads the same
// cached data as the staff prescription pages, so both show every change.
export function MedicalRecordPrescription({
  medicalRecordId,
  canEdit,
}: {
  medicalRecordId: string;
  canEdit: boolean;
}) {
  const viewerId = useAuthStore((state) => state.user?.id);

  if (!viewerId) return null;

  return (
    <PrescriptionView
      key={viewerId + medicalRecordId}
      viewerId={viewerId}
      medicalRecordId={medicalRecordId}
      canEdit={canEdit}
    />
  );
}
