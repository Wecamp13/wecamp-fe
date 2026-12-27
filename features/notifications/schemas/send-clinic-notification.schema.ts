import { z } from "zod";

import type { Clinic } from "@/features/clinics/types/clinic.types";
import { notificationContentSchema } from "./send-notification.schema";

// An empty id means that nothing was chosen by hand. Only a sole clinic can be
// assumed then.
export function findChosenClinic(clinics: Clinic[], id: string) {
  if (!id) return clinics.length === 1 ? clinics[0] : undefined;
  return clinics.find((clinic) => clinic.id === id);
}

// Resolves with the clinic itself, as the user saw it. Messages are keys under
// `notifications.clinic_send.errors`.
export const sendClinicNotificationSchema = (clinics: Clinic[]) =>
  notificationContentSchema.extend({
    clinic: z.string().transform((id, context) => {
      const clinic = findChosenClinic(clinics, id);
      if (clinic?.is_active) return clinic;

      context.addIssue({
        code: "custom",
        message: clinic ? "clinic_inactive" : "clinic",
      });
      return z.NEVER;
    }),
  });

type Schema = ReturnType<typeof sendClinicNotificationSchema>;
export type SendClinicNotificationInput = z.input<Schema>;
export type SendClinicNotificationValues = z.output<Schema>;
