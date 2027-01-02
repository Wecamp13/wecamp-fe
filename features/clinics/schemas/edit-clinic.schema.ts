import type { Clinic, UpdateClinicPayload } from "../types/clinic.types";
import {
  createClinicFormSchema,
  type CreateClinicFormValues,
} from "./create-clinic.schema";

export const editClinicFormSchema = createClinicFormSchema;
export type EditClinicFormValues = CreateClinicFormValues;

function coordinateText(value: number | null) {
  return value == null ? "" : String(value);
}

export function clinicToEditFormValues(clinic: Clinic): EditClinicFormValues {
  return {
    name: clinic.name,
    description: clinic.description ?? "",
    phone: clinic.phone ?? "",
    email: clinic.email ?? "",
    address: clinic.address ?? "",
    city: clinic.city ?? "",
    latitude: coordinateText(clinic.latitude),
    longitude: coordinateText(clinic.longitude),
    logo_url: clinic.logo_url ?? "",
  };
}

function optionalTextOrNull(value: string) {
  const trimmed = value.trim();
  return trimmed === "" ? null : trimmed;
}

function optionalNumberOrNull(value: string) {
  const trimmed = value.trim();
  return trimmed === "" ? null : Number(trimmed);
}

export function toUpdateClinicPayload(
  values: EditClinicFormValues,
): UpdateClinicPayload {
  return {
    name: values.name.trim(),
    description: optionalTextOrNull(values.description),
    phone: optionalTextOrNull(values.phone),
    email: optionalTextOrNull(values.email),
    address: optionalTextOrNull(values.address),
    city: optionalTextOrNull(values.city),
    latitude: optionalNumberOrNull(values.latitude),
    longitude: optionalNumberOrNull(values.longitude),
    logo_url: optionalTextOrNull(values.logo_url),
  };
}
