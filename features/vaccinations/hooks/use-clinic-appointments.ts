import { useMutation, useQuery } from "@tanstack/react-query";
import { useFormatter, useTranslations } from "next-intl";
import { z } from "zod";
import { visits, type Visit } from "@/features/appointments/api/visits";
import { getAssignedClinics } from "@/features/clinics/api/clinic.api";
import appointmentMedRecordApi from "@/features/medical-records/api/appointment-med-record.api";
import type { MedicalRecordDetailData } from "@/features/medical-records/types/medical-record.types";

export type ClinicRecord = Pick<MedicalRecordDetailData, "id" | "pet_id" | "clinic_id" | "pet" | "clinic" | "examined_at">;

export type ClinicSelection = {
  recordId: string;
  clinicId: string;
  pet: { id: string; name: string; avatar_url: null; date_of_birth: null };
  identity: string;
};

export function useClinicSelection() {
  const t = useTranslations("vaccinations.create");
  const format = useFormatter();
  return (record: ClinicRecord): ClinicSelection | undefined => {
    const { id, pet, clinic } = record;
    if (!pet?.name?.trim() || !clinic?.name?.trim() || pet.id !== record.pet_id || clinic.id !== record.clinic_id ||
        ![id, pet.id, clinic.id].every(value => z.uuid().safeParse(value).success)) return;

    const examined = new Date(record.examined_at);
    return {
      recordId: id, clinicId: clinic.id,
      pet: { id: pet.id, name: pet.name, avatar_url: null, date_of_birth: null },
      identity: t("clinicContext", {
        species: pet.species, clinic: clinic.name,
        date: Number.isNaN(examined.getTime()) ? "—" : format.dateTime(examined, { dateStyle: "medium" }),
      }),
    };
  };
}

export function useVaccinationClinics(userId: string) {
  return useQuery({
    queryKey: ["clinics", "vaccination", userId, "assigned"],
    queryFn: async ({ signal }) => {
      const { items } = await getAssignedClinics({ page: 1, limit: -1, sort_by: "name", sort_order: "ASC" }, signal);
      return items.filter(item => item.is_active && z.uuid().safeParse(item.id).success);
    },
    retry: false, gcTime: 0,
  });
}

export const visitLimit = 5;

export function useCompletedVisits(userId: string, clinicId: string, page: number, from: string, to: string) {
  const params = new URLSearchParams({
    clinic_id: clinicId, status: "COMPLETED", sort_by: "appointment_date", sort_order: "DESC",
    page: String(page), limit: String(visitLimit),
  });
  if (from) params.set("from_date", from);
  if (to) params.set("to_date", to);
  const query = params.toString();
  return useQuery({
    queryKey: ["appointments", userId, "vaccination", query],
    enabled: !!clinicId && !(from && to && from > to),
    retry: false, gcTime: 0,
    queryFn: async ({ signal }) => {
      const data = await visits.list(query, signal);
      if (data.items.some(visit => visit.status !== "COMPLETED" || visit.clinic?.id !== clinicId ||
          !visit.pet?.name || !z.uuid().safeParse(visit.id).success)) throw new Error("Invalid appointment list");
      return data;
    },
  });
}

export function useVisitRecord() {
  const selectionFor = useClinicSelection();
  return useMutation({
    retry: false, gcTime: 0,
    mutationFn: async (visit: Visit) => {
      const { data } = await appointmentMedRecordApi.detail(visit.id);
      const selection = selectionFor(data);
      if (!selection || data.appointment_id !== visit.id || selection.pet.id !== visit.pet.id ||
          selection.clinicId !== visit.clinic.id) throw new Error("Unexpected medical record");
      return selection;
    },
  });
}
