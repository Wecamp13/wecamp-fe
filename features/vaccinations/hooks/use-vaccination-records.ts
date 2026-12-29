import { useQuery } from "@tanstack/react-query";
import medicalRecordApi from "@/features/medical-records/api/medical-record.api";
import type { MedicalRecordQuery } from "@/features/medical-records/types/medical-record.types";

export function useVaccinationRecords(userId: string, petId: string, page: number) {
  const params: MedicalRecordQuery = {
    pet_id: petId, page, limit: 10, sort_by: "examined_at", sort_order: "DESC",
  };
  return useQuery({
    queryKey: ["medical-records", "vaccination", userId, params],
    queryFn: async () => {
      const { data } = await medicalRecordApi.list(params);
      if (!data.meta || data.items.some(record => record.pet_id !== petId)) {
        throw new Error("Invalid medical record list");
      }
      return data;
    },
    retry: false, gcTime: 0,
  });
}

export function useVaccinationRecord(userId: string, petId: string, recordId: string) {
  return useQuery({
    queryKey: ["medical-records", "vaccination", userId, petId, recordId],
    enabled: Boolean(recordId),
    queryFn: async () => {
      const { data } = await medicalRecordApi.detail(recordId);
      if (data.id !== recordId || data.pet_id !== petId || !data.clinic?.name) {
        throw new Error("Invalid medical record");
      }
      return data.clinic.name;
    },
    retry: false, gcTime: 0,
  });
}
