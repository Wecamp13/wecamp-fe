"use client";

import { useTranslations } from "next-intl";

import { useAddPrescriptionItem } from "../hooks/use-add-prescription-item";
import type { Prescription } from "../types/prescription.types";
import { MedicineDialog } from "./MedicineDialog";

export function AddMedicineDialog({
  viewerId,
  prescription,
  open,
  onOpenChange,
}: {
  viewerId: string;
  prescription: Prescription;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const t = useTranslations("prescriptions.add_medicine");
  const mutation = useAddPrescriptionItem(viewerId, prescription);

  return (
    <MedicineDialog
      text={{
        title: t("title"),
        description: t("description"),
        submit: t("submit"),
        not_found: t("not_found"),
        error: t("error"),
      }}
      mutation={mutation}
      open={open}
      onOpenChange={onOpenChange}
      onSave={async (payload) => {
        await mutation.mutateAsync(payload);
        return t("success");
      }}
    />
  );
}
