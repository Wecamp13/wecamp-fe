import { z } from "zod";

// POST /api/appointments/{appointmentId}/medical-record
// ADMIN, CLINIC_ADMIN
export const diagnosisSchema = z.object({
  name: z.string().min(1, "diagnosis_name.required"),
  description: z.string().nullable().optional(),
  severity: z.enum(["MILD", "MODERATE", "SEVERE"]).nullable().optional(),
});

export const createAppointmentMedRecordSchema = z.object({
  examination_notes: z.string().nullable().optional(),
  treatment_notes: z.string().nullable().optional(),
  diagnoses: z.array(diagnosisSchema).default([]),
});

export type CreateAppointmentMedRecordSchema = z.infer<
  typeof createAppointmentMedRecordSchema
>;

// PATCH /api/medical-records/{id}
// ADMIN, CLINIC_ADMIN
export const updateMedicalRecordSchema = z.object({
  examination_notes: z.string().nullable().optional(),
  treatment_notes: z.string().nullable().optional(),
});

export type UpdateMedicalRecordSchema = z.infer<
  typeof updateMedicalRecordSchema
>;
