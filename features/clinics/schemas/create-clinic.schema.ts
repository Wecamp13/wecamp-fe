import { z } from "zod";

import type { CreateClinicPayload } from "../types/clinic.types";

function isBlank(value: string) {
  return value.trim() === "";
}

function isOptionalEmail(value: string) {
  return isBlank(value) || z.string().email().safeParse(value.trim()).success;
}

function isOptionalCoordinate(value: string, min: number, max: number) {
  if (isBlank(value)) {
    return true;
  }

  const parsed = Number(value.trim());
  return Number.isFinite(parsed) && parsed >= min && parsed <= max;
}

export const createClinicFormSchema = z.object({
  name: z.string().trim().min(1, "requiredName"),
  description: z.string(),
  phone: z.string(),
  email: z.string().refine(isOptionalEmail, "invalidEmail"),
  address: z.string(),
  city: z.string(),
  latitude: z
    .string()
    .refine((value) => isOptionalCoordinate(value, -90, 90), "invalidLatitude"),
  longitude: z
    .string()
    .refine(
      (value) => isOptionalCoordinate(value, -180, 180),
      "invalidLongitude",
    ),
  logo_url: z.string(),
});

export type CreateClinicFormValues = z.infer<typeof createClinicFormSchema>;

export const emptyCreateClinicFormValues: CreateClinicFormValues = {
  name: "",
  description: "",
  phone: "",
  email: "",
  address: "",
  city: "",
  latitude: "",
  longitude: "",
  logo_url: "",
};

function optionalText(value: string) {
  const trimmed = value.trim();
  return trimmed === "" ? undefined : trimmed;
}

function optionalNumber(value: string) {
  const trimmed = value.trim();
  return trimmed === "" ? undefined : Number(trimmed);
}

export function toCreateClinicPayload(
  values: CreateClinicFormValues,
): CreateClinicPayload {
  const description = optionalText(values.description);
  const phone = optionalText(values.phone);
  const email = optionalText(values.email);
  const address = optionalText(values.address);
  const city = optionalText(values.city);
  const latitude = optionalNumber(values.latitude);
  const longitude = optionalNumber(values.longitude);
  const logoUrl = optionalText(values.logo_url);

  return {
    name: values.name.trim(),
    ...(description ? { description } : {}),
    ...(phone ? { phone } : {}),
    ...(email ? { email } : {}),
    ...(address ? { address } : {}),
    ...(city ? { city } : {}),
    ...(latitude !== undefined ? { latitude } : {}),
    ...(longitude !== undefined ? { longitude } : {}),
    ...(logoUrl ? { logo_url: logoUrl } : {}),
  };
}
