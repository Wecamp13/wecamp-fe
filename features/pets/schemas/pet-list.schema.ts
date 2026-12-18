import { z } from "zod";
import { petSchema } from "./pet.schema";

export const petListSchema = z.object({
  code: z.literal(200),
  message: z.string(),
  data: z.object({
    items: z.array(petSchema),
    meta: z.object({
      page: z.int().positive(),
      limit: z.int().positive(),
      total: z.int().nonnegative(),
      total_pages: z.int().nonnegative(),
    }),
  }),
});

export const createdPetSchema = z.object({
  code: z.literal(201),
  message: z.string(),
  data: petSchema,
});
