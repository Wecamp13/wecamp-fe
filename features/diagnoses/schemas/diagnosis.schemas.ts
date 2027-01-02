import { z } from "zod";

export const diagnosisSeveritySchema = z.enum(["MILD", "MODERATE", "SEVERE"]);

export const createDiagnosisSchema = z.object({
  name: z.string().trim().min(1, "name.required"),
  description: z.string().nullable().optional(),
  severity: diagnosisSeveritySchema.nullable().optional(),
});

export type CreateDiagnosisFormValues = z.infer<typeof createDiagnosisSchema>;

export type UpdateDiagnosisFormValues = Partial<CreateDiagnosisFormValues>;
