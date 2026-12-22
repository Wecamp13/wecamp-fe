import { describe, expect, it } from "vitest";

import type { UserRole } from "@/features/profile/types/profile-user.types";

import { getRedirectPath } from "./get-redirect-path";

describe("getRedirectPath", () => {
  it.each<[UserRole[], string]>([
    [["ADMIN"], "/admin/dashboard"],
    [["CLINIC_ADMIN"], "/clinic-admin/dashboard"],
    [["CUSTOMER"], "/clinics"],
    [["ADMIN", "CUSTOMER"], "/admin/dashboard"],
    [["CLINIC_ADMIN", "CUSTOMER"], "/clinic-admin/dashboard"],
    [["ADMIN", "CLINIC_ADMIN"], "/admin/dashboard"],
    [["CUSTOMER", "CLINIC_ADMIN"], "/clinic-admin/dashboard"],
    [["CUSTOMER", "ADMIN"], "/admin/dashboard"],
    [["CUSTOMER", "CLINIC_ADMIN", "ADMIN"], "/admin/dashboard"],
  ])("routes %j to %s", (roles, expected) => {
    expect(getRedirectPath(roles)).toBe(expected);
  });

  it("falls back to /clinics when roles are empty", () => {
    expect(getRedirectPath([])).toBe("/clinics");
  });
});
