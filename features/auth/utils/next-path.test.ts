import { afterEach, describe, expect, it } from "vitest";

import { getSafeNextPath, withNextPath } from "./get-redirect-path";
import { saveOAuthNextPath, takeOAuthNextPath } from "./oauth-next-path";

const page = "/clinics/1/services/2";

afterEach(() => sessionStorage.clear());

describe("return page", () => {
  it.each([
    "https://evil.example",
    "//evil.example",
    "/\\evil.example",
    "/\t/evil.example",
    "/\n/evil.example",
    "javascript:alert(1)",
    "",
    null,
  ])("leaves out %j", (next) => {
    expect(getSafeNextPath(next)).toBeNull();
    expect(withNextPath("/register", next)).toBe("/register");
  });

  it("keeps an internal page in the link", () => {
    expect(withNextPath("/register", page)).toBe(
      "/register?next=%2Fclinics%2F1%2Fservices%2F2",
    );
  });

  it("waits through Google sign-in and is used once", () => {
    saveOAuthNextPath(page);

    expect(takeOAuthNextPath()).toBe(page);
    expect(takeOAuthNextPath()).toBeNull();
  });

  it("is cleared by a normal Google sign-in", () => {
    saveOAuthNextPath(page);
    saveOAuthNextPath(null);

    expect(takeOAuthNextPath()).toBeNull();
  });
});
