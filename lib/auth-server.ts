import { cache } from "react";
import { cookies } from "next/headers";
import { redirect, notFound } from "next/navigation";
import { normalizeRoles } from "@/features/auth/utils/get-redirect-path";
import type { UserRole } from "@/features/profile/types/profile-user.types";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

// Set during `next build` by Next.js. Server redirects are skipped at build
// time to keep prerendering safe; client-side guards take over after hydration.
const IS_BUILD = process.env.NEXT_PHASE === "phase-production-build";

export type ServerAuthStatus =
  | "authenticated"
  | "unauthenticated"
  | "forbidden"
  // The backend could not be reached, so roles could not be verified.
  | "unverified";

async function getServerTokens() {
  const cookieStore = await cookies();
  return {
    accessToken: cookieStore.get("accessToken")?.value,
    refreshToken: cookieStore.get("refreshToken")?.value,
  };
}

async function fetchServerProfile(
  accessToken: string
): Promise<{ roles: UserRole[] } | null> {
  if (!API_URL) return null;

  try {
    const res = await fetch(`${API_URL}/api/profile`, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
      cache: "no-store",
    });

    if (!res.ok) return null;

    const json = await res.json();
    const user = json?.data;
    if (!user || !Array.isArray(user.roles)) return null;

    return {
      roles: normalizeRoles(user.roles),
    };
  } catch {
    return null;
  }
}

// Reads the session cookie at most once per server request.
const getServerAccessToken = cache(async (): Promise<string | null> => {
  if (IS_BUILD) return null;
  const { accessToken } = await getServerTokens();
  return accessToken ?? null;
});

// Fetches the profile at most once per server request, so the layout and the
// page-level guard do not call the backend twice.
const getServerProfile = cache(async (accessToken: string) => {
  return fetchServerProfile(accessToken);
});

// Resolves authentication and role authorization without interrupting render.
// Used by the layout gate to decide whether protected chrome may render.
export async function getServerAuthStatus(
  requiredRoles?: ReadonlyArray<UserRole>
): Promise<ServerAuthStatus> {
  if (IS_BUILD) return "unverified";

  const accessToken = await getServerAccessToken();
  if (!accessToken) return "unauthenticated";

  if (!requiredRoles || requiredRoles.length === 0) {
    return "authenticated";
  }

  const profile = await getServerProfile(accessToken);

  // Only enforce roles when the backend verified the profile. If the backend
  // is unreachable, allow rendering and let the client guard decide.
  if (!profile) return "unverified";

  const hasRole = requiredRoles.some((role) => profile.roles.includes(role));
  return hasRole ? "authenticated" : "forbidden";
}

// Server-side route protection. Call this from a page-level guard wrapped in a
// Suspense boundary (see ServerPageGuard), so Next.js instant validation can
// treat redirect/notFound throws as scoped to the page segment.
// - Missing access token -> redirect to /login (no content rendered).
// - Required role missing (only when backend verification succeeds)
//   -> notFound() (404).
// When the backend is unreachable (e.g. during build), role enforcement
// falls back to the client-side guard instead of denying access.
export async function protectServerRoute(
  requiredRoles?: ReadonlyArray<UserRole>
): Promise<void> {
  const status = await getServerAuthStatus(requiredRoles);

  if (status === "unauthenticated") {
    redirect("/login");
  }

  if (status === "forbidden") {
    notFound();
  }
}
