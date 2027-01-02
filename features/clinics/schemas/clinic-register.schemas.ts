import { z } from "zod";

const coordinate = (min: number, max: number, requiredKey: string, rangeKey: string) =>
  z
    .number()
    .optional()
    .refine((value) => value !== undefined, requiredKey)
    .refine(
      (value) => value === undefined || (value >= min && value <= max),
      rangeKey
    );

export const ClinicRegisterSchema = z.object({
  name: z.string().trim().min(1, "requiredName"),
  description: z.string().nullable().optional(),
  phone: z
    .string()
    .trim()
    .min(1, "requiredPhone")
    .regex(/^\d{10,12}$/, "invalidPhone"),
  email: z.string().trim().min(1, "requiredEmail").email("invalidEmail"),
  address: z.string().trim().min(1, "requiredAddress"),
  city: z.string().trim().min(1, "requiredCity"),
  latitude: coordinate(-90, 90, "requiredLatitude", "invalidLatitudeRange"),
  longitude: coordinate(
    -180,
    180,
    "requiredLongitude",
    "invalidLongitudeRange"
  ),
  logo_url: z.string().url("invalidLogoUrl").nullable().optional(),
});

export type ClinicRegisterFormValues = z.infer<typeof ClinicRegisterSchema>;
