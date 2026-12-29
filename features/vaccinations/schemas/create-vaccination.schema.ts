import { z } from "zod";
import { sources } from "../constants/vaccination.constants";
import type { Area } from "../types/vaccination.types";

export const emptyVaccination = {
  vaccine_name: "", administered_at: "", next_due_at: "", batch_number: "",
  linked: false, medical_record_id: "", administering_clinic_name: "", notes: "",
};

export function vaccinationFieldsSchema(birth: string | null, timeZone: string, area: Area = "admin", fixedRecordId?: string) {
  return z.object({
    vaccine_name: z.string().trim().min(1, "required").max(255, "max255"),
    administered_at: z.iso.date("date").refine(value => {
      const today = new Intl.DateTimeFormat("en-CA", {
        timeZone, year: "numeric", month: "2-digit", day: "2-digit",
      }).format(new Date());
      return value <= today && (!birth || value >= birth);
    }, "date"),
    next_due_at: z.string().refine(value => !value || z.iso.date().safeParse(value).success, "due"),
    batch_number: z.string().trim().max(100, "max100"),
    notes: z.string().trim().max(2000, "max2000"),
    linked: z.boolean().transform(linked => area === "clinic-admin" || (area === "admin" && linked)),
    medical_record_id: z.string().transform(id => area === "clinic-admin" ? fixedRecordId ?? "" : id),
    administering_clinic_name: z.string().trim(),
  }).superRefine((values, ctx) => {
    if (values.next_due_at && values.next_due_at <= values.administered_at) {
      ctx.addIssue({ code: "custom", path: ["next_due_at"], message: "due" });
    }
    if (values.linked && !z.uuid().safeParse(values.medical_record_id).success) {
      ctx.addIssue({ code: "custom", path: ["medical_record_id"], message: "selectRecord" });
    }
    if (!values.linked && values.administering_clinic_name.length > 255) {
      ctx.addIssue({ code: "custom", path: ["administering_clinic_name"], message: "max255" });
    }
  });
}

export function createVaccinationSchema(birth: string | null, timeZone: string, area: Area = "admin", fixedRecordId?: string) {
  return vaccinationFieldsSchema(birth, timeZone, area, fixedRecordId).transform(values => ({
    vaccine_name: values.vaccine_name,
    administered_at: values.administered_at,
    ...(values.next_due_at && { next_due_at: values.next_due_at }),
    ...(values.batch_number && { batch_number: values.batch_number }),
    ...(values.notes && { notes: values.notes }),
    ...(values.linked
      ? { medical_record_id: values.medical_record_id }
      : values.administering_clinic_name ? { administering_clinic_name: values.administering_clinic_name } : {}),
  }));
}

export const vaccinationWriteSchema = z.object({
  code: z.literal(201),
  data: z.object({
    id: z.uuid(), pet_id: z.uuid(), vaccine_name: z.string(), source: z.enum(sources),
    administered_at: z.iso.date(), next_due_at: z.iso.date().nullable(),
    medical_record_id: z.uuid().nullable(), recorded_by_clinic_id: z.uuid().nullable(),
    administering_clinic_name: z.string().nullable(), batch_number: z.string().nullable(),
    notes: z.string().nullable(), created_at: z.iso.datetime({ offset: true }), updated_at: z.iso.datetime({ offset: true }),
  }),
});

export type VaccinationFields = z.input<ReturnType<typeof createVaccinationSchema>>;
export type CreateVaccinationPayload = z.output<ReturnType<typeof createVaccinationSchema>>;
export type CreatedVaccination = z.infer<typeof vaccinationWriteSchema>["data"];
