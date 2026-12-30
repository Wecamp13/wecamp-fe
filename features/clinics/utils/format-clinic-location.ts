import type { Clinic } from "../types/clinic.types";

export function formatClinicLocation(clinic: Pick<Clinic, "address" | "city">) {
  return [clinic.address, clinic.city].filter(Boolean).join(", ");
}
