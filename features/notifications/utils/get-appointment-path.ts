import type { UserRole } from "@/features/profile/types/profile-user.types";
import type { PortalKey } from "@/lib/portal";

const APPOINTMENT_PATHS: Record<PortalKey, string> = {
  admin: "/admin/appointments",
  clinic_admin: "/clinic-admin/appointments",
  customer: "/customer/appointments",
};

// Stays in the current portal, except for an ADMIN: the customer appointment
// screens refuse that role even when the account is also a CUSTOMER.
export function getAppointmentPath(
  appointmentId: string,
  roles: readonly UserRole[],
  portal: PortalKey,
): string {
  const target = roles.includes("ADMIN") ? "admin" : portal;
  return `${APPOINTMENT_PATHS[target]}/${appointmentId}`;
}
