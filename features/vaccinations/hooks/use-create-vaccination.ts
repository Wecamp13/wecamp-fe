import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createVaccination } from "../api/create-vaccination.api";
import { areas } from "../constants/vaccination.constants";
import type { CreateVaccinationPayload } from "../schemas/create-vaccination.schema";
import type { Area } from "../types/vaccination.types";

export function useCreateVaccination(area: Area, userId: string, petId: string) {
  const client = useQueryClient();
  return useMutation({
    retry: false,
    mutationFn: (payload: CreateVaccinationPayload) => createVaccination(petId, areas[area].scope, payload),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ["vaccinations", "list", userId] });
      void client.invalidateQueries({ queryKey: ["pets", "vaccination-history", userId, petId] });
    },
  });
}
