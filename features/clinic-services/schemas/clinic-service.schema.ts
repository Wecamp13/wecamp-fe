import { z } from "zod";

export const CLINIC_SERVICE_SYMPTOMS_MAX_LENGTH = 1000;

export const clinicServiceSymptomsSchema = z
  .string()
  .trim()
  .max(CLINIC_SERVICE_SYMPTOMS_MAX_LENGTH, "symptomsTooLong")
  .nullable()
  .optional()
  .transform((value) => (value ? value : null));

const nameSchema = z.string().trim().min(1, "nameRequired");

const descriptionSchema = z.string().trim();

const durationMinutesSchema = z.string().refine((value) => {
  const parsed = Number(value);
  return (
    value.trim().length > 0 &&
    Number.isInteger(parsed) &&
    parsed > 0
  );
}, "durationInvalid");

const validPrice = (value: string) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0;
};

export const createClinicServiceFormSchema = z.object({
  name: nameSchema,
  description: descriptionSchema,
  symptoms: clinicServiceSymptomsSchema,
  price: z
    .string()
    .refine((value) => value.trim().length > 0, "priceRequired")
    .refine(validPrice, "priceInvalid"),
  durationMinutes: durationMinutesSchema,
});

export const editClinicServiceFormSchema = z.object({
  name: nameSchema,
  description: descriptionSchema,
  symptoms: clinicServiceSymptomsSchema,
  price: z
    .string()
    .refine(
      (value) => value.trim().length > 0 && validPrice(value),
      "priceInvalid",
    ),
  durationMinutes: durationMinutesSchema,
});

export type ClinicServiceFormValues = z.input<
  typeof createClinicServiceFormSchema
>;

export type ClinicServiceFormData = z.output<
  typeof createClinicServiceFormSchema
>;

export type ClinicServiceFormField =
  | "name"
  | "symptoms"
  | "price"
  | "durationMinutes";

const clinicServiceFormFields: readonly ClinicServiceFormField[] = [
  "name",
  "symptoms",
  "price",
  "durationMinutes",
];

export function toClinicServiceFieldErrors(
  issues: readonly { path: readonly PropertyKey[]; message: string }[],
  translate: (message: string) => string,
): Partial<Record<ClinicServiceFormField, string>> {
  const errors: Partial<Record<ClinicServiceFormField, string>> = {};

  for (const issue of issues) {
    const field = issue.path[0];
    if (
      typeof field === "string" &&
      clinicServiceFormFields.includes(field as ClinicServiceFormField) &&
      !errors[field as ClinicServiceFormField]
    ) {
      errors[field as ClinicServiceFormField] = translate(issue.message);
    }
  }

  return errors;
}
