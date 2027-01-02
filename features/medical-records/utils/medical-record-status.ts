import type { useTranslations } from "next-intl";

type TFunction = ReturnType<typeof useTranslations>;

export const KNOWN_APPOINTMENT_STATUSES = [
  "PENDING",
  "CONFIRMED",
  "REJECTED",
  "COMPLETED",
  "CANCELLED",
] as const;

export type AppointmentStatus = (typeof KNOWN_APPOINTMENT_STATUSES)[number];

export function isKnownAppointmentStatus(
  status: string,
): status is AppointmentStatus {
  return (KNOWN_APPOINTMENT_STATUSES as readonly string[]).includes(status);
}

export function getAppointmentStatusLabel(t: TFunction, status: string) {
  return isKnownAppointmentStatus(status) ? t(`statuses.${status}`) : status;
}

export function getAppointmentStatusClassName(status: string) {
  switch (status) {
    case "CONFIRMED":
    case "COMPLETED":
      return "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-400";
    case "PENDING":
      return "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-400";
    case "REJECTED":
    case "CANCELLED":
      return "border-red-200 bg-red-50 text-red-700 dark:border-red-800 dark:bg-red-950/40 dark:text-red-400";
    default:
      return "border-border bg-muted text-muted-foreground";
  }
}
