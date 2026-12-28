import { z } from "zod";
import { petListSchema } from "./pet-list.schema";
import { petSchema } from "./pet.schema";

const vaccination = z.object({
  id: z.uuid(),
  vaccine_name: z.string().trim().min(1),
  administered_at: z.iso.date(),
  next_due_at: z.iso.date().nullable(),
  source: z.enum(["SELF_REPORTED", "CLINIC_RECORDED", "ADMIN_RECORDED"]),
  administering_clinic_name: z.string().nullable(),
  recorded_by_clinic: z.object({ id: z.uuid(), name: z.string() }).nullable(),
});

export const petVaccinationHistorySchema = petListSchema.extend({
  data: petListSchema.shape.data.extend({
    pet: petSchema.pick({ id: true, name: true, species: true, avatar_url: true }),
    items: z.array(vaccination),
  }),
});
