import { describe, expect, it } from "vitest";

import type { UserRole } from "@/features/profile/types/profile-user.types";

import {
  getRedirectPath,
  getSafeNextPath,
  buildLoginRedirectUrl,
  isPathAuthorizedForRoles,
  normalizeRoles,
  resolvePostLoginPath,
} from "./get-redirect-path";

const ROLE_LANDING_CASES: Array<[UserRole[], string]> = [
  [["ADMIN"], "/admin/dashboard"],
  [["CLINIC_ADMIN"], "/clinic-admin/dashboard"],
  [["CUSTOMER"], "/clinics"],
  [["ADMIN", "CUSTOMER"], "/admin/dashboard"],
  [["CLINIC_ADMIN", "CUSTOMER"], "/clinic-admin/dashboard"],
  [["ADMIN", "CLINIC_ADMIN"], "/admin/dashboard"],
  [["CUSTOMER", "CLINIC_ADMIN"], "/clinic-admin/dashboard"],
  [["CUSTOMER", "ADMIN"], "/admin/dashboard"],
  [["ADMIN", "CUSTOMER", "CLINIC_ADMIN"], "/admin/dashboard"],
  [["CUSTOMER", "CLINIC_ADMIN", "ADMIN"], "/admin/dashboard"],
  [[], "/clinics"],
];

describe("getRedirectPath", () => {
  it.each(ROLE_LANDING_CASES)("routes %j to %s", (roles, expected) => {
    expect(getRedirectPath(roles)).toBe(expected);
  });

  it("never falls back to /profile", () => {
    for (const [roles] of ROLE_LANDING_CASES) {
      expect(getRedirectPath(roles)).not.toBe("/profile");
    }
  });
});

describe("normalizeRoles", () => {
  it("accepts the string roles returned by GET /api/profile", () => {
    expect(normalizeRoles(["ADMIN"])).toEqual(["ADMIN"]);
    expect(normalizeRoles(["CLINIC_ADMIN"])).toEqual(["CLINIC_ADMIN"]);
    expect(normalizeRoles(["CUSTOMER"])).toEqual(["CUSTOMER"]);
    expect(normalizeRoles(["ADMIN", "CUSTOMER"])).toEqual([
      "ADMIN",
      "CUSTOMER",
    ]);
  });

  it("accepts the role objects returned by POST /api/auth/login", () => {
    expect(
      normalizeRoles([
        { id: "role-1", name: "ADMIN", description: "" },
        { id: "role-2", name: "CLINIC_ADMIN", description: "" },
      ]),
    ).toEqual(["ADMIN", "CLINIC_ADMIN"]);
  });

  it("filters out invalid or unknown roles", () => {
    expect(
      normalizeRoles([
        "CUSTOMER",
        "SUPERADMIN",
        null,
        42,
        { name: "ADMIN" },
        { name: "UNKNOWN" },
        { name: 123 },
        {},
      ]),
    ).toEqual(["CUSTOMER", "ADMIN"]);
  });

  it("returns an empty list for non-array input", () => {
    expect(normalizeRoles(undefined)).toEqual([]);
    expect(normalizeRoles(null)).toEqual([]);
    expect(normalizeRoles("ADMIN")).toEqual([]);
    expect(normalizeRoles({ roles: ["ADMIN"] })).toEqual([]);
  });
});

describe("getSafeNextPath", () => {
  it("accepts internal absolute paths", () => {
    expect(getSafeNextPath("/admin/dashboard")).toBe("/admin/dashboard");
    expect(getSafeNextPath("/customer/pets/123?tab=edit")).toBe(
      "/customer/pets/123?tab=edit",
    );
  });

  it("rejects protocol-relative URLs (open redirect)", () => {
    expect(getSafeNextPath("//evil.com")).toBeNull();
    expect(getSafeNextPath("/\\evil.com")).toBeNull();
  });

  it("rejects non-path values", () => {
    expect(getSafeNextPath("https://evil.com")).toBeNull();
    expect(getSafeNextPath("evil.com")).toBeNull();
    expect(getSafeNextPath(null)).toBeNull();
    expect(getSafeNextPath(undefined)).toBeNull();
    expect(getSafeNextPath("")).toBeNull();
  });
});

describe("isPathAuthorizedForRoles", () => {
  it("authorizes role-scoped routes only for matching roles", () => {
    expect(isPathAuthorizedForRoles("/admin/users", ["ADMIN"])).toBe(true);
    expect(isPathAuthorizedForRoles("/admin/users", ["CLINIC_ADMIN"])).toBe(
      false,
    );
    expect(
      isPathAuthorizedForRoles("/clinic-admin/dashboard", ["CLINIC_ADMIN"]),
    ).toBe(true);
    expect(
      isPathAuthorizedForRoles("/customer/pets", ["CUSTOMER"]),
    ).toBe(true);
    expect(isPathAuthorizedForRoles("/customer/pets", ["ADMIN"])).toBe(false);
  });

  it("authorizes shared authenticated routes for every role", () => {
    expect(isPathAuthorizedForRoles("/profile", ["CUSTOMER"])).toBe(true);
    expect(isPathAuthorizedForRoles("/profile/edit", ["ADMIN"])).toBe(true);
    expect(isPathAuthorizedForRoles("/clinics", ["CLINIC_ADMIN"])).toBe(true);
  });

  it("rejects auth routes and unsafe paths", () => {
    expect(isPathAuthorizedForRoles("/login", ["ADMIN"])).toBe(false);
    expect(isPathAuthorizedForRoles("/register", ["ADMIN"])).toBe(false);
    expect(isPathAuthorizedForRoles("/auth/callback", ["ADMIN"])).toBe(false);
    expect(isPathAuthorizedForRoles("//evil.com", ["ADMIN"])).toBe(false);
  });
});

describe("resolvePostLoginPath", () => {
  it("preserves a safe authorized next path", () => {
    expect(
      resolvePostLoginPath(["ADMIN", "CUSTOMER"], "/customer/pets?tab=all"),
    ).toBe("/customer/pets?tab=all");
    expect(resolvePostLoginPath(["ADMIN"], "/admin/users")).toBe("/admin/users");
    expect(
      resolvePostLoginPath(["CLINIC_ADMIN"], "/clinic-admin/dashboard"),
    ).toBe("/clinic-admin/dashboard");
    expect(resolvePostLoginPath(["CUSTOMER"], "/profile/edit")).toBe(
      "/profile/edit",
    );
  });

  it("falls back to role landing when next is unauthorized or unsafe", () => {
    expect(resolvePostLoginPath(["CUSTOMER"], "/admin/dashboard")).toBe(
      "/clinics",
    );
    expect(resolvePostLoginPath(["ADMIN"], "/clinic-admin/dashboard")).toBe(
      "/admin/dashboard",
    );
    expect(resolvePostLoginPath(["CLINIC_ADMIN"], "/customer/pets")).toBe(
      "/clinic-admin/dashboard",
    );
    expect(resolvePostLoginPath(["ADMIN"], "//evil.com")).toBe(
      "/admin/dashboard",
    );
    expect(resolvePostLoginPath(["ADMIN"], "/login")).toBe("/admin/dashboard");
  });

  it.each(ROLE_LANDING_CASES)(
    "never uses /profile as next for roles %j (lands on %s)",
    (roles, expected) => {
      expect(resolvePostLoginPath(roles, "/profile")).toBe(expected);
      expect(resolvePostLoginPath(roles, "/profile/")).toBe(expected);
      expect(resolvePostLoginPath(roles, "/profile?tab=overview")).toBe(
        expected,
      );
      expect(resolvePostLoginPath(roles, "/profile#security")).toBe(expected);
    },
  );

  it.each(ROLE_LANDING_CASES)(
    "uses role landing when no next is provided for roles %j",
    (roles, expected) => {
      expect(resolvePostLoginPath(roles)).toBe(expected);
      expect(resolvePostLoginPath(roles, null)).toBe(expected);
      expect(resolvePostLoginPath(roles, "")).toBe(expected);
    },
  );
});

describe("buildLoginRedirectUrl", () => {
  it("preserves a safe internal path", () => {
    expect(buildLoginRedirectUrl("/admin/dashboard")).toBe(
      "/login?next=%2Fadmin%2Fdashboard",
    );
  });

  it("appends the query string", () => {
    expect(buildLoginRedirectUrl("/profile/edit", "tab=security")).toBe(
      "/login?next=%2Fprofile%2Fedit%3Ftab%3Dsecurity",
    );
  });

  it("returns plain /login for unsafe paths", () => {
    expect(buildLoginRedirectUrl("//evil.com")).toBe("/login");
    expect(buildLoginRedirectUrl("https://evil.com")).toBe("/login");
  });
});
