import { z } from "zod";

export const petIdSchema = z.uuid();

export const petSchema = z.object({
  id: petIdSchema,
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

export const petDetailsSchema = z.object({
  code: z.literal(200),
  message: z.string(),
  data: petSchema,
});

export const adminPetOwnerSchema = z.object({
  id: petIdSchema,
  full_name: z.string(),
});

export const adminPetDetailsSchema = petDetailsSchema.extend({
  data: petSchema.extend({
    owner: adminPetOwnerSchema.extend({
      email: z.string().nullable(),
      phone: z.string().nullable(),
    }).optional(),
  }),
});

export type AdminPetProfile = z.infer<typeof adminPetDetailsSchema>["data"];

export const deletePetSchema = z.object({
  code: z.literal(200),
  message: z.string(),
  data: z.null(),
});
