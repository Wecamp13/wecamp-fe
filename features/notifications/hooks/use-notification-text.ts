"use client";

import { useTranslations } from "next-intl";
import type {
  AppointmentNotificationType,
  Notification,
} from "../types/notification.types";

const APPOINTMENT_TYPES: readonly string[] = [
  "APPOINTMENT_CREATED",
  "APPOINTMENT_CONFIRMED",
  "APPOINTMENT_REJECTED",
  "APPOINTMENT_CANCELLED",
  "APPOINTMENT_COMPLETED",
] satisfies AppointmentNotificationType[];

function isAppointmentType(type: string): type is AppointmentNotificationType {
  return APPOINTMENT_TYPES.includes(type);
}

// Automatic notifications are translated from `type` and `data`. Announcements
// are written by a person, so they are shown as stored; so is anything this
// client cannot translate, using the server's English text.
export function useNotificationText() {
  const t = useTranslations("notifications");

  return ({
    type,
    data,
    title,
    message,
  }: Pick<Notification, "type" | "data" | "title" | "message">) => {
    if (
      !isAppointmentType(type) ||
      !data?.pet_name ||
      !data.clinic_name ||
      !data.appointment_date
    ) {
      return { title, message };
    }

    const text = t(`types.${type}.message`, {
      pet: data.pet_name,
      clinic: data.clinic_name,
      // DD/MM/YYYY in both languages, like the appointment screens.
      date: data.appointment_date.split("-").reverse().join("/"),
    });

    return {
      title: t(`types.${type}.title`),
      message: data.reason
        ? `${text} ${t("reason", { reason: data.reason })}`
        : text,
    };
  };
}
