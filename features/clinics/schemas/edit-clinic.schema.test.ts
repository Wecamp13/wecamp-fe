import { describe, expect, it } from "vitest";

import type { Clinic } from "../types/clinic.types";
import {
  clinicToEditFormValues,
  editClinicFormSchema,
  toUpdateClinicPayload,
} from "./edit-clinic.schema";

const clinic: Clinic = {
  id: "10000000-0000-4000-8000-000000000001",
  name: "Sunrise Pet Clinic",
  description: "Full-service companion animal clinic",
  phone: "0901234567",
  email: "clinic@example.com",
  address: "18 Nguyen Hue, District 1",
  city: "Ho Chi Minh City",
  latitude: 10.75,
  longitude: 106.7,
  logo_url: "https://example.com/logo.png",
  is_active: true,
  created_at: "2026-01-01T00:00:00.000Z",
  updated_at: "2026-01-02T00:00:00.000Z",
};

describe("clinicToEditFormValues", () => {
  it("prefills profile fields and leaves missing values blank", () => {
    expect(clinicToEditFormValues(clinic)).toEqual({
      name: "Sunrise Pet Clinic",
      description: "Full-service companion animal clinic",
      phone: "0901234567",
      email: "clinic@example.com",
      address: "18 Nguyen Hue, District 1",
      city: "Ho Chi Minh City",
      latitude: "10.75",
      longitude: "106.7",
      logo_url: "https://example.com/logo.png",
    });

    expect(
      clinicToEditFormValues({
        ...clinic,
        description: null,
        phone: null,
        email: null,
        address: null,
        city: null,
        latitude: null,
        longitude: null,
        logo_url: null,
      }),
    ).toMatchObject({
      description: "",
      phone: "",
      latitude: "",
      logo_url: "",
    });
  });
});

describe("toUpdateClinicPayload", () => {
  it("sends trimmed profile fields and nulls for cleared optional values", () => {
    expect(
      toUpdateClinicPayload({
        ...clinicToEditFormValues(clinic),
        name: "  Sunrise Pet Clinic  ",
        city: " Hue ",
        phone: "  ",
        latitude: "",
      }),
    ).toEqual({
      name: "Sunrise Pet Clinic",
      description: "Full-service companion animal clinic",
      phone: null,
      email: "clinic@example.com",
      address: "18 Nguyen Hue, District 1",
      city: "Hue",
      latitude: null,
      longitude: 106.7,
      logo_url: "https://example.com/logo.png",
    });
  });

  it("does not include is_active or clinic admin assignment", () => {
    const payload = toUpdateClinicPayload(clinicToEditFormValues(clinic));
    expect(payload).not.toHaveProperty("is_active");
    expect(payload).not.toHaveProperty("clinic_admin_ids");
  });
});

describe("editClinicFormSchema", () => {
  it("requires a clinic name", () => {
    const result = editClinicFormSchema.safeParse({
      ...clinicToEditFormValues(clinic),
      name: "   ",
    });
    expect(result.success).toBe(false);
  });
});
