import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { toast } from "@/components/ui/toast";
import { updateVaccination } from "../api/vaccination.api";
import type { VaccinationPatch } from "../schemas/update-vaccination.schema";
import type { VaccinationDetails, VaccinationScope } from "../types/vaccination.types";

export function useUpdateVaccination(userId: string, scope: VaccinationScope) {
  const client = useQueryClient();
  const t = useTranslations("vaccinations.edit");
  return useMutation({
    retry: false,
    mutationFn: ({ record, changes }: { record: VaccinationDetails; changes: VaccinationPatch }) =>
      updateVaccination(record, scope, changes),
    onSuccess: (_, { record }) => {
      const detail = { queryKey: ["vaccinations", "detail", userId, scope, record.id], exact: true };
      void client.invalidateQueries(detail, { throwOnError: true }).catch(() => {
        toast.add({ type: "warning", title: t("refreshError") });
      });
      void client.invalidateQueries({ queryKey: ["vaccinations", "list", userId] });
      void client.invalidateQueries({ queryKey: ["pets", "vaccination-history", userId, record.pet.id] });
    },
  });
}
