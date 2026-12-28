import type { UserRole } from "@/features/profile/types/profile-user.types";

export type HeaderVariant = "public" | "customer";

export interface HeaderNavItem {
  key: string;
  href: string;
  labelKey: string;
}

export const PUBLIC_NAV_ITEMS: readonly HeaderNavItem[] = [
  {
    key: "clinics",
    href: "/clinics",
    labelKey: "index.cta.exploreClinics",
  },
];

export const CUSTOMER_NAV_ITEMS: readonly HeaderNavItem[] = [
  {
    key: "dashboard",
    href: "/customer/dashboard",
    labelKey: "dashboard.title",
  },
  {
    key: "clinics",
    href: "/clinics",
    labelKey: "index.cta.exploreClinics",
  },
  {
    key: "pets",
    href: "/customer/pets",
    labelKey: "pets.title",
  },
  {
    key: "appointments",
    href: "/customer/appointments",
    labelKey: "visits.mine",
  },
  {
    key: "vaccinations",
    href: "/customer/vaccinations",
    labelKey: "vaccinations.title",
  },
  {
    key: "clinic-register",
    href: "/clinic-register",
    labelKey: "index.cta.clinicRegister",
  },
];

export function hasCustomerRole(roles: readonly UserRole[]): boolean {
  return roles.includes("CUSTOMER");
}

export function isNavItemActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function getHeaderNavItems({
  variant,
  isCustomer,
}: {
  variant: HeaderVariant;
  isCustomer: boolean;
}): HeaderNavItem[] {
  const items: HeaderNavItem[] =
    variant === "public" ? [...PUBLIC_NAV_ITEMS] : [];

  if (isCustomer) {
    items.push(...CUSTOMER_NAV_ITEMS);
  }

  const seenHrefs = new Set<string>();
  return items.filter((item) => {
    if (seenHrefs.has(item.href)) return false;
    seenHrefs.add(item.href);
    return true;
  });
}
