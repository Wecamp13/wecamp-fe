import type { UserRole } from "@/features/profile/types/profile-user.types";

const VALID_ROLES: readonly UserRole[] = ["ADMIN", "CLINIC_ADMIN", "CUSTOMER"];

export function isUserRole(value: string): value is UserRole {
  return VALID_ROLES.includes(value as UserRole);
}

export function normalizeRoles(rawRoles: unknown): UserRole[] {
  if (!Array.isArray(rawRoles)) return [];

  return rawRoles
    .map((role) => {
      if (typeof role === "string") return role.trim();

      if (typeof role === "object" && role !== null && "name" in role) {
        const name = (role as { name?: unknown }).name;
        return typeof name === "string" ? name.trim() : null;
      }

      return null;
    })
    .filter(
      (role): role is UserRole => typeof role === "string" && isUserRole(role)
    );
}

const ROLE_ROUTE_RULES: ReadonlyArray<{ prefix: string; role: UserRole }> = [
  { prefix: "/admin", role: "ADMIN" },
  { prefix: "/clinic-admin", role: "CLINIC_ADMIN" },
  { prefix: "/customer", role: "CUSTOMER" },
];

export function getRedirectPath(roles: readonly UserRole[]): string {
  if (roles.includes("ADMIN")) {
    return "/admin/dashboard";
  }

  if (roles.includes("CLINIC_ADMIN")) {
    return "/clinic-admin/dashboard";
  }

  return "/clinics";
}

export function getSafeNextPath(candidate?: string | null): string | null {
  if (!candidate) return null;
  if (!candidate.startsWith("/")) return null;
  if (candidate.startsWith("//")) return null;
  // Browsers read "\" as "/" and drop tabs and line breaks, so either could
  // turn an internal path into another site.
  if (/[\\\u0000-\u001f]/.test(candidate)) return null;
  return candidate;
}

export function isPathAuthorizedForRoles(
  path: string,
  roles: readonly UserRole[]
): boolean {
  const safePath = getSafeNextPath(path);
  if (!safePath) return false;

  const pathname = safePath.split(/[?#]/, 1)[0];

  if (
    pathname === "/login" ||
    pathname === "/register" ||
    pathname === "/auth" ||
    pathname.startsWith("/auth/")
  ) {
    return false;
  }

  for (const { prefix, role } of ROLE_ROUTE_RULES) {
    if (pathname === prefix || pathname.startsWith(`${prefix}/`)) {
      return roles.includes(role);
    }
  }

  return true;
}

function isProfileRootPath(path: string): boolean {
  const pathname = path.split(/[?#]/, 1)[0].replace(/\/+$/, "") || "/";
  return pathname === "/profile";
}

export function resolvePostLoginPath(
  roles: readonly UserRole[],
  next?: string | null
): string {
  const safeNext = getSafeNextPath(next);
  if (
    safeNext &&
    !isProfileRootPath(safeNext) &&
    isPathAuthorizedForRoles(safeNext, roles)
  ) {
    return safeNext;
  }
  return getRedirectPath(roles);
}

/** Adds the page to return to. An unsafe or missing one is left out. */
export function withNextPath(path: string, next?: string | null): string {
  const safeNext = getSafeNextPath(next);
  return safeNext ? `${path}?next=${encodeURIComponent(safeNext)}` : path;
}

export function buildLoginRedirectUrl(pathname: string, search = ""): string {
  return withNextPath("/login", search ? `${pathname}?${search}` : pathname);
}
