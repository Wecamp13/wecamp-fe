import { z } from "zod";

const pet = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(1),
  species: z.string().min(1),
  breed: z.string().nullable(),
  gender: z.string().nullable(),
  date_of_birth: z.string().nullable(),
  weight: z.number().nullable(),
  color: z.string().nullable(),
  notes: z.string().nullable(),
  avatar_url: z.string().nullable(),
  // An owner summary indicates an admin response outside the My Pets scope.
  owner: z.never().optional(),
});

export const petListSchema = z.object({
  code: z.literal(200),
  message: z.string(),
  data: z.object({
    items: z.array(pet),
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
  data: pet,
});
