import type { VaccinationDetails } from "../types/vaccination.types";
import { emptyVaccination, type VaccinationFields } from "./create-vaccination.schema";

export type VaccinationPatch = Partial<{
  vaccine_name: string;
  administered_at: string;
  next_due_at: string | null;
  batch_number: string | null;
  notes: string | null;
  administering_clinic_name: string | null;
}>;

export function siteIsLocked(record: VaccinationDetails) {
  return !!record.medical_record_id || !!record.recorded_by_clinic || record.source === "CLINIC_RECORDED";
}

export function editDefaults(record: VaccinationDetails): VaccinationFields {
  return {
    ...emptyVaccination,
    vaccine_name: record.vaccine_name,
    administered_at: record.administered_at,
    next_due_at: record.next_due_at ?? "",
    batch_number: record.batch_number ?? "",
    notes: record.notes ?? "",
    administering_clinic_name: record.administering_clinic_name ?? "",
  };
}

export function vaccinationChanges(record: VaccinationDetails, fields: VaccinationFields): VaccinationPatch {
  const changes: VaccinationPatch = {};
  if (fields.vaccine_name.trim() !== record.vaccine_name.trim()) changes.vaccine_name = fields.vaccine_name.trim();
  const changedDate = fields.administered_at !== record.administered_at;
  if (changedDate) changes.administered_at = fields.administered_at;
  // PATCH clears the existing reminder if the administration date changes without next_due_at.
  const reminder = fields.next_due_at || null;
  if (changedDate || reminder !== record.next_due_at) changes.next_due_at = reminder;
  for (const key of ["batch_number", "notes", "administering_clinic_name"] as const) {
    if (key === "administering_clinic_name" && siteIsLocked(record)) continue;
    const value = fields[key].trim() || null;
    if (value !== (record[key]?.trim() || null)) changes[key] = value;
  }
  return changes;
}
