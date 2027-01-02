"use client";

import { useTranslations } from "next-intl";

import { useUpdatePrescriptionItem } from "../hooks/use-update-prescription-item";
import { changedMedicineFields } from "../schemas/prescription.schema";
import type { Prescription, PrescriptionItem } from "../types/prescription.types";
import { MedicineDialog } from "./MedicineDialog";

export function EditMedicineDialog({
  viewerId,
  prescription,
  medicine,
  open,
  onOpenChange,
}: {
  viewerId: string;
  prescription: Prescription;
  // As it was when Edit was pressed. A refresh in the background must not make
  // an untouched field look changed.
  medicine: PrescriptionItem;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const t = useTranslations("prescriptions.edit_medicine");
  const mutation = useUpdatePrescriptionItem(viewerId, prescription);

  return (
    <MedicineDialog
      text={{
        title: t("title"),
        description: t("description"),
        submit: t("submit"),
        not_found: t("not_found"),
        error: t("error"),
      }}
      medicine={medicine}
      mutation={mutation}
      open={open}
      onOpenChange={onOpenChange}
      onSave={async (payload) => {
        const changes = changedMedicineFields(medicine, payload);
        await mutation.mutateAsync({ id: medicine.id, changes });
        return t(changes.medication_name ? "success_renamed" : "success");
      }}
    />
  );
}
