import { z } from "zod";

// Not a business limit: the largest value the API can store.
export const MAX_DURATION_DAYS = 2147483647;

// Every message is a key of prescriptions.form.
const requiredText = z.string().trim().min(1, "required");
const optionalText = z
  .string()
  .trim()
  .transform((value) => value || null);

export const prescriptionItemSchema = z.object({
  medication_name: requiredText,
  dosage: requiredText,
  frequency: requiredText,
  // Typed as text, so 1.5 or 1e2 is refused instead of being converted.
  duration_days: z
    .string()
    .trim()
    .min(1, "required")
    .regex(/^\d*$/, "duration_invalid")
    .transform(Number)
    .refine(
      (days) => days >= 1 && days <= MAX_DURATION_DAYS,
      "duration_invalid",
    ),
  instructions: optionalText,
});

export type PrescriptionItemFields = z.input<typeof prescriptionItemSchema>;
export type PrescriptionItemPayload = z.output<typeof prescriptionItemSchema>;

export type UpdatePrescriptionItemPayload = Partial<PrescriptionItemPayload>;

// The API keeps the fields that are not sent, and refuses an empty body.
export function changedMedicineFields(
  before: PrescriptionItemPayload,
  after: PrescriptionItemFields | PrescriptionItemPayload,
): UpdatePrescriptionItemPayload {
  const medication_name = after.medication_name.trim();
  const dosage = after.dosage.trim();
  const frequency = after.frequency.trim();
  const duration_days = Number(after.duration_days);
  const instructions = after.instructions?.trim() || null;

  return {
    ...(medication_name !== before.medication_name.trim() && {
      medication_name,
    }),
    ...(dosage !== before.dosage.trim() && { dosage }),
    ...(frequency !== before.frequency.trim() && { frequency }),
    ...(duration_days !== before.duration_days && { duration_days }),
    ...(instructions !== (before.instructions?.trim() || null) && {
      instructions,
    }),
  };
}

export const createPrescriptionSchema = z.object({
  issued_at: z.iso.date("date_invalid"),
  instructions: optionalText,
  items: z.array(prescriptionItemSchema).min(1),
});

export type CreatePrescriptionFields = z.input<typeof createPrescriptionSchema>;
export type CreatePrescriptionPayload = z.output<
  typeof createPrescriptionSchema
>;

export const editPrescriptionSchema = createPrescriptionSchema.pick({
  issued_at: true,
  instructions: true,
});

export type EditPrescriptionFields = z.input<typeof editPrescriptionSchema>;
export type EditPrescriptionValues = z.output<typeof editPrescriptionSchema>;
export type UpdatePrescriptionPayload = Partial<EditPrescriptionValues>;

// The API keeps the fields that are not sent, and refuses an empty body.
export function changedPrescriptionFields(
  before: EditPrescriptionValues,
  after: EditPrescriptionFields | EditPrescriptionValues,
): UpdatePrescriptionPayload {
  const instructions = after.instructions?.trim() || null;

  return {
    ...(after.issued_at !== before.issued_at && {
      issued_at: after.issued_at,
    }),
    ...(instructions !== before.instructions && { instructions }),
  };
}

export const emptyPrescriptionItem: PrescriptionItemFields = {
  medication_name: "",
  dosage: "",
  frequency: "",
  duration_days: "",
  instructions: "",
};
