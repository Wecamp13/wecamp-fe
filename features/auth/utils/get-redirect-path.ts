import type { UserRole } from "@/features/profile/types/profile-user.types";

const VALID_ROLES: readonly UserRole[] = ["ADMIN", "CLINIC_ADMIN", "CUSTOMER"];

export function isUserRole(value: string): value is UserRole {
  return VALID_ROLES.includes(value as UserRole);
}

export function getRedirectPath(roles: readonly UserRole[]): string {
  if (roles.includes("ADMIN")) {
    return "/admin/dashboard";
  }

  if (roles.includes("CLINIC_ADMIN")) {
    return "/clinic-admin/dashboard";
  }

  return "/clinics";
}
