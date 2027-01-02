import type { UserRole } from "@/features/profile/types/profile-user.types";

export type PortalKey = "admin" | "clinic_admin" | "customer";

export interface PortalConfig {
  key: PortalKey;
  role: UserRole;
  destination: string;
  labelKey: string;
}

export const PORTALS: readonly PortalConfig[] = [
  {
    key: "admin",
    role: "ADMIN",
    destination: "/admin/dashboard",
    labelKey: "portal.admin",
  },
  {
    key: "clinic_admin",
    role: "CLINIC_ADMIN",
    destination: "/clinic-admin/dashboard",
    labelKey: "portal.clinic_admin",
  },
  {
    key: "customer",
    role: "CUSTOMER",
    destination: "/customer/pets",
    labelKey: "portal.customer",
  },
];

export function availablePortals(roles: readonly UserRole[]): PortalConfig[] {
  return PORTALS.filter((p) => roles.includes(p.role));
}

export function getCurrentPortal(pathname: string): PortalKey | null {
  if (pathname.startsWith("/admin")) return "admin";
  if (pathname.startsWith("/clinic-admin")) return "clinic_admin";
  if (pathname.startsWith("/customer")) return "customer";
  return null;
}
