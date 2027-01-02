import { describe, expect, it } from "vitest";

import {
  createClinicFormSchema,
  emptyCreateClinicFormValues,
  toCreateClinicPayload,
} from "./create-clinic.schema";

describe("createClinicFormSchema", () => {
  it("requires a clinic name", () => {
    const result = createClinicFormSchema.safeParse(emptyCreateClinicFormValues);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.message).toBe("requiredName");
    }
  });

  it("accepts a name-only clinic and optional valid fields", () => {
    expect(
      createClinicFormSchema.safeParse({
        ...emptyCreateClinicFormValues,
        name: "Sunrise Pet Clinic",
        email: "hello@sunrisepet.example",
        latitude: "10.75",
        longitude: "106.7",
      }).success,
    ).toBe(true);
  });

  it("rejects an invalid optional email or coordinate", () => {
    expect(
      createClinicFormSchema.safeParse({
        ...emptyCreateClinicFormValues,
        name: "Sunrise Pet Clinic",
        email: "not-an-email",
      }).success,
    ).toBe(false);
    expect(
      createClinicFormSchema.safeParse({
        ...emptyCreateClinicFormValues,
        name: "Sunrise Pet Clinic",
        latitude: "120",
      }).success,
    ).toBe(false);
  });
});

describe("toCreateClinicPayload", () => {
  it("omits blank optional fields and keeps numeric coordinates", () => {
    expect(
      toCreateClinicPayload({
        ...emptyCreateClinicFormValues,
        name: "  Sunrise Pet Clinic  ",
        city: " Hue ",
        latitude: "10.75",
        longitude: "",
      }),
    ).toEqual({
      name: "Sunrise Pet Clinic",
      city: "Hue",
      latitude: 10.75,
    });
  });
});
