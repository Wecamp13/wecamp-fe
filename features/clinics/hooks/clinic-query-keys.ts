import { ClinicPublicQuery } from "../types/clinic-public.types";
import type {
  ClinicAdminListParams,
  ClinicListParams,
} from "../types/clinic.types";

export const clinicQueryKeys = {
  list: (params: ClinicListParams, skipAuth = false) =>
    ["clinics", "list", params, skipAuth] as const,

  publicList: (params: ClinicPublicQuery) =>
    ["clinics", "public-list", params] as const,

  assigned: (params: ClinicListParams) =>
    ["clinics", "assigned", params] as const,
  detail: (id: string, skipAuth = false) =>
    ["clinics", "detail", id, skipAuth] as const,
  services: (clinicId: string, page: number, limit: number) =>
    ["clinics", "services", clinicId, page, limit, true] as const,
  service: (clinicId: string, serviceId: string) =>
    ["clinics", "service", clinicId, serviceId, true] as const,
  adminLists: (clinicId: string) => ["clinics", "admins", clinicId] as const,
  admins: (clinicId: string, params: ClinicAdminListParams) =>
    ["clinics", "admins", clinicId, params] as const,
};
