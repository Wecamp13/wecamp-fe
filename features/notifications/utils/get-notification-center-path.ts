import type { UserRole } from "@/features/profile/types/profile-user.types";
import {
  availablePortals,
  getCurrentPortal,
  type PortalKey,
} from "@/lib/portal";

export const NOTIFICATION_CENTER_PATHS: Record<PortalKey, string> = {
  admin: "/admin/notifications",
  clinic_admin: "/clinic-admin/notifications",
  customer: "/customer/notifications",
};

// Stays in the portal the user is in; elsewhere uses their first portal.
export function getNotificationCenterPath(
  roles: readonly UserRole[],
  pathname: string,
): string {
  const portals = availablePortals(roles).map(({ key }) => key);
  const current = getCurrentPortal(pathname);

  return NOTIFICATION_CENTER_PATHS[
    portals.find((key) => key === current) ?? portals[0] ?? "customer"
  ];
}
