import { describe, expect, it } from "vitest";
import { getHeaderNavItems } from "@/lib/header-navigation";

describe("customer header navigation", () => {
  it("keeps Dashboard out of the customer navigation", () => {
    const items = getHeaderNavItems({ variant: "customer", isCustomer: true });

    expect(items.map((item) => item.href)).not.toContain("/customer/dashboard");
    expect(items.map((item) => item.href)).toContain("/customer/appointments");
    expect(items.map((item) => item.href)).toContain("/customer/pets");
  });
});
