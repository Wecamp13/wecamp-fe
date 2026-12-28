import { z } from "zod";
import { sources } from "../constants/vaccination.constants";

const summary = z.object({ id: z.uuid(), name: z.string() });

export const vaccinationItemSchema = z.object({
  id: z.uuid(),
  pet: summary.extend({ species: z.string(), avatar_url: z.string().nullable() }),
  vaccine_name: z.string(),
  administered_at: z.iso.date(),
  next_due_at: z.iso.date().nullable(),
  source: z.enum(sources),
  administering_clinic_name: z.string().nullable(),
  recorded_by_clinic: summary.nullable(),
});

export const vaccinationListSchema = z.object({
  data: z.object({
    items: z.array(vaccinationItemSchema),
    meta: z.object({
      page: z.int().positive(),
      limit: z.int().positive(),
      total: z.int().nonnegative(),
      total_pages: z.int().nonnegative(),
    }),
  }),
});
