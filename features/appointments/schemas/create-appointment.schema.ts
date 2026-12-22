import { z } from "zod";

export function today(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

export const createAppointmentSchema = z.object({
  pet_id: z.uuid(),
  clinic_id: z.uuid(),
  clinic_service_id: z.uuid(),
  appointment_date: z.iso.date().refine((value) => value >= today()),
  symptoms: z.string().trim().max(1000).optional(),
  notes: z.string().trim().max(1000).optional(),
});

export type AppointmentRequest = z.infer<typeof createAppointmentSchema>;

export const createdAppointment = z.object({
  data: z
    .object({
      id: z.uuid(),
      status: z.literal("PENDING"),
      appointment_date: z.iso.date(),
      service_name_snapshot: z.string().nullable(),
    })
    .passthrough(),
});
