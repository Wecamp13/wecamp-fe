import type { UserRole } from "@/features/profile/types/profile-user.types";

const VALID_ROLES: readonly UserRole[] = ["ADMIN", "CLINIC_ADMIN", "CUSTOMER"];

export function isUserRole(value: string): value is UserRole {
  return VALID_ROLES.includes(value as UserRole);
}

// Accepts both role shapes returned by the backend: string names from
// `GET /api/profile` and `{ name }` role objects from `POST /api/auth/login`.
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
    .filter((role): role is UserRole => typeof role === "string" && isUserRole(role));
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

// Returns a sanitized internal path suitable for the `next` query param.
// Only same-origin absolute paths (starting with a single "/") are allowed;
// protocol-relative URLs ("//evil.com") and backslash tricks ("/\evil") are
// rejected to prevent open redirects.
export function getSafeNextPath(candidate?: string | null): string | null {
  if (!candidate) return null;
  if (!candidate.startsWith("/")) return null;
  if (candidate.startsWith("//") || candidate.startsWith("/\\")) return null;
  return candidate;
}

export function isPathAuthorizedForRoles(
  path: string,
  roles: readonly UserRole[],
): boolean {
  const safePath = getSafeNextPath(path);
  if (!safePath) return false;

  const pathname = safePath.split(/[?#]/, 1)[0];

  // Do not send an authenticated user back into the auth flow.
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

  // Public and shared authenticated routes are available to every role.
  return true;
}

// `/profile` is the shared account page and must never be used as the
// post-login destination. Returning users to their role landing page keeps the
// login flow deterministic even when a stale `next=/profile` query is present.
function isProfileRootPath(path: string): boolean {
  const pathname = path.split(/[?#]/, 1)[0].replace(/\/+$/, "") || "/";
  return pathname === "/profile";
}

// Resolves the post-login destination: keep a sanitized `next` only when the
// authenticated user is authorized for it; otherwise use role-priority landing.
export function resolvePostLoginPath(
  roles: readonly UserRole[],
  next?: string | null,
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

// Builds the login URL that preserves the originally requested location.
// `search` is the query string WITHOUT a leading "?".
export function buildLoginRedirectUrl(pathname: string, search = ""): string {
  const target = search ? `${pathname}?${search}` : pathname;
  const next = getSafeNextPath(target);

  return next ? `/login?next=${encodeURIComponent(next)}` : "/login";
}
