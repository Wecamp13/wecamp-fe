import { z } from "zod";

export const ClinicRegisterSchema = z.object({
  name: z.string().min(1),
  description: z.string().nullable().optional(),
  phone: z.string().nullable().optional(),
  email: z.string().email().nullable().optional(),
  address: z.string().nullable().optional(),
  city: z.string().nullable().optional(),
  latitude: z.number().min(-90).max(90).nullable().optional(),
  longitude: z.number().min(-180).max(180).nullable().optional(),
  logo_url: z.string().url().nullable().optional(),
});

export type ClinicRegisterFormValues = z.infer<typeof ClinicRegisterSchema>;
