import { test } from "vitest";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import {
  createAppointmentSchema,
  createdAppointment,
  today,
} from "./create-appointment.schema";

const input = {
  pet_id: randomUUID(),
  clinic_id: randomUUID(),
  clinic_service_id: randomUUID(),
  appointment_date: today(),
};

test("the booking date rolls over at midnight in Vietnam", () => {
  assert.equal(today(new Date("2026-12-18T16:59:59Z")), "2026-12-18");
  assert.equal(today(new Date("2026-12-18T17:00:00Z")), "2026-12-19");
});

test("today works without optional text", () => {
  assert.deepEqual(createAppointmentSchema.parse(input), input);
});

test("all three selections must be UUIDs", () => {
  for (const key of ["pet_id", "clinic_id", "clinic_service_id"]) {
    assert.equal(
      createAppointmentSchema.safeParse({ ...input, [key]: "" }).success,
      false,
    );
  }
});

test("past, impossible and timestamp values fail", () => {
  for (const appointment_date of [
    "2000-01-01",
    "2099-02-30",
    "2099-01-01T12:00:00Z",
  ]) {
    assert.equal(
      createAppointmentSchema.safeParse({ ...input, appointment_date }).success,
      false,
    );
  }
});

test("both text fields trim and enforce the API limit", () => {
  for (const key of ["notes", "symptoms"] as const) {
    const text = "x".repeat(1000);
    assert.equal(
      createAppointmentSchema.parse({ ...input, [key]: " " + text })[key],
      text,
    );
    assert.equal(
      createAppointmentSchema.safeParse({ ...input, [key]: text + "x" })
        .success,
      false,
    );
  }
});

test("only a pending booking produces a success receipt", () => {
  const data = {
    id: randomUUID(),
    status: "PENDING",
    appointment_date: today(),
    service_name_snapshot: "Exam",
  };
  assert.deepEqual(createdAppointment.parse({ data }).data, data);
  assert.equal(
    createdAppointment.safeParse({ data: { ...data, status: "REJECTED" } })
      .success,
    false,
  );
});
