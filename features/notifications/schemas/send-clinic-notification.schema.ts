import { z } from "zod";

import type { Clinic } from "@/features/clinics/types/clinic.types";
import { notificationContentSchema } from "./send-notification.schema";

// Resolves with the clinic itself, as the user saw it: `findClinic` has to be
// the function that also fills the field. Messages are keys under
// `notifications.clinic_send.errors`.
export const sendClinicNotificationSchema = (
  findClinic: (id: string) => Clinic | undefined,
) =>
  notificationContentSchema.extend({
    clinic: z.string().transform((id, context) => {
      const clinic = findClinic(id);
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
