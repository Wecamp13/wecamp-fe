import { expect, it } from "vitest";
import { createVaccinationSchema, emptyVaccination } from "./create-vaccination.schema";

const schema = createVaccinationSchema("2020-01-01", "Asia/Ho_Chi_Minh");
const valid = { ...emptyVaccination, vaccine_name: "  DHPP ", administered_at: "2021-02-03" };

it("only emits customer input even if a linked record or ownership fields are supplied", () => {
  const customer = createVaccinationSchema("2020-01-01", "Asia/Ho_Chi_Minh", "customer");
  const fields = {
    ...valid, linked: true, medical_record_id: crypto.randomUUID(), administering_clinic_name: " Local Vet ",
    owner_user_id: "other", created_by_user_id: "other", source: "CLINIC_RECORDED",
    recorded_by_clinic_id: crypto.randomUUID(), notes: " test ", batch_number: " A1 ", next_due_at: "2022-02-03",
  };
  expect(customer.parse(fields)).toEqual({
    vaccine_name: "DHPP", administered_at: valid.administered_at, next_due_at: "2022-02-03",
    administering_clinic_name: "Local Vet", notes: "test", batch_number: "A1",
  });
  expect(customer.safeParse({ ...fields, administering_clinic_name: "X".repeat(256) }).success).toBe(false);
});

it.each([
  { vaccine_name: " " }, { vaccine_name: "A".repeat(256) }, { administered_at: "2021-02-29" },
  { administered_at: "2019-12-31" }, { administered_at: "2999-01-01" }, { next_due_at: "2021-02-03" },
  { next_due_at: "2021-01-02" }, { batch_number: "X".repeat(101) }, { notes: "x".repeat(2001) },
  { administering_clinic_name: "x".repeat(256) }, { linked: true, medical_record_id: "bad" },
])("rejects invalid vaccination fields %#", fields => {
  expect(schema.safeParse({ ...valid, ...fields }).success).toBe(false);
});

it("omits blank fields and only sends the active location mode", () => {
  const fields = { ...valid, administering_clinic_name: "  Happy Vet  ", medical_record_id: crypto.randomUUID() };
  const expected = { vaccine_name: "DHPP", administered_at: valid.administered_at };
  expect(schema.parse(fields)).toEqual({ ...expected, administering_clinic_name: "Happy Vet" });
  expect(schema.parse({ ...fields, linked: true })).toEqual({ ...expected, medical_record_id: fields.medical_record_id });
});
