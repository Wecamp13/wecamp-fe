import { z } from "zod";
import { vaccinationItemSchema } from "./vaccination-list.schema";

export const vaccinationIdSchema = vaccinationItemSchema.shape.id.toLowerCase();

export const vaccinationDetailsSchema = z.object({
  data: vaccinationItemSchema.extend({
    id: vaccinationIdSchema,
    medical_record_id: z.uuid().nullable(),
    batch_number: z.string().nullable(),
    notes: z.string().nullable(),
    created_at: z.iso.datetime({ offset: true }),
    updated_at: z.iso.datetime({ offset: true }),
    can_edit: z.boolean(),
    can_delete: z.boolean(),
  }),
});
