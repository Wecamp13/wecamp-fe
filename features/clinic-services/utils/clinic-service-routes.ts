import { AuthService } from "@/api/auth-service";

export const ADMIN_CLINICS_ROUTE_BASE = "/admin/clinics";
export const CLINIC_ADMIN_CLINICS_ROUTE_BASE = "/clinic-admin/clinics";

export function resolveClinicServicesRouteBase(routeBase?: string): string {
  const trimmed = routeBase?.trim();

  if (trimmed) {
    return trimmed.replace(/\/+$/, "");
  }

  if (
    AuthService.hasAnyRole(["CLINIC_ADMIN"]) &&
    !AuthService.hasAnyRole(["ADMIN"])
  ) {
    return CLINIC_ADMIN_CLINICS_ROUTE_BASE;
  }

  return ADMIN_CLINICS_ROUTE_BASE;
}

export function clinicServicesPath(
  routeBase: string | undefined,
  clinicId: string
): string {
  return `${resolveClinicServicesRouteBase(routeBase)}/${encodeURIComponent(
    clinicId
  )}/services`;
}

export function clinicServiceDetailPath(
  routeBase: string | undefined,
  clinicId: string,
  serviceId: string
): string {
  return `${clinicServicesPath(routeBase, clinicId)}/${encodeURIComponent(
    serviceId
  )}`;
}
