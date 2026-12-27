import type { UserRole } from "@/features/profile/types/profile-user.types";
import type { PortalKey } from "@/lib/portal";
import type { NotificationType } from "../types/notification.types";

const APPOINTMENT_PATHS: Record<PortalKey, string> = {
  admin: "/admin/appointments",
  clinic_admin: "/clinic-admin/appointments",
  customer: "/customer/appointments",
};

// The side each type is sent to. APPOINTMENT_CANCELLED is missing because it
// goes to both and nothing in the notification tells which one this is.
const ADDRESSEES: Partial<
  Record<NotificationType, { role: UserRole; portal: PortalKey }>
> = {
  APPOINTMENT_CREATED: { role: "CLINIC_ADMIN", portal: "clinic_admin" },
  APPOINTMENT_CONFIRMED: { role: "CUSTOMER", portal: "customer" },
  APPOINTMENT_REJECTED: { role: "CUSTOMER", portal: "customer" },
  APPOINTMENT_COMPLETED: { role: "CUSTOMER", portal: "customer" },
};

// A clinic owner is often also a customer, and only one portal has the actions
// that belong to the notification, whichever portal it was opened in. An ADMIN
// always uses the admin screens: the customer ones refuse that role.
export function getAppointmentPath(
  appointmentId: string,
  type: NotificationType,
  roles: readonly UserRole[],
  currentPortal: PortalKey,
): string {
  const addressee = ADDRESSEES[type];
  let portal = currentPortal;
  if (roles.includes("ADMIN")) portal = "admin";
  else if (addressee && roles.includes(addressee.role)) {
    portal = addressee.portal;
  }

  return `${APPOINTMENT_PATHS[portal]}/${appointmentId}`;
}
