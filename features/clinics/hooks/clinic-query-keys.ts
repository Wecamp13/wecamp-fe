import type { ClinicListParams } from "../types/clinic.types";

export const clinicQueryKeys = {
  list: (params: ClinicListParams, skipAuth = false) =>
    ["clinics", "list", params, skipAuth] as const,
  detail: (id: string, skipAuth = false) =>
    ["clinics", "detail", id, skipAuth] as const,
};
