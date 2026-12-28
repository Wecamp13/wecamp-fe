import { describe, expect, it } from "vitest";
import { getHeaderNavItems } from "@/lib/header-navigation";

describe("customer header navigation", () => {
  it("includes the dashboard for authenticated customers", () => {
    const items = getHeaderNavItems({ variant: "customer", isCustomer: true });

    expect(items).toContainEqual({
      key: "dashboard",
      href: "/customer/dashboard",
      labelKey: "dashboard.title",
    });
  });

  it("does not expose customer-only navigation to unauthenticated visitors", () => {
    const items = getHeaderNavItems({ variant: "customer", isCustomer: false });

    expect(items).toEqual([]);
  });
});
