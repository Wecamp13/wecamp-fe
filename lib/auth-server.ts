import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { normalizeRoles } from "@/features/auth/utils/get-redirect-path";
import type { UserRole } from "@/features/profile/types/profile-user.types";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

// Set during `next build` by Next.js. Server redirects are skipped at build
// time to keep prerendering safe; client-side guards take over after hydration.
const IS_BUILD = process.env.NEXT_PHASE === "phase-production-build";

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

// Server-side route protection. Runs before protected content is rendered.
// - Missing access token -> redirect to /login (no content rendered).
// - Required role missing (only when backend verification succeeds)
//   -> redirect to /404.
// When the backend is unreachable (e.g. during build), role enforcement
// falls back to the client-side guard instead of redirecting.
export async function protectServerRoute(
  requiredRoles?: ReadonlyArray<UserRole>
): Promise<void> {
  if (IS_BUILD) return;

  const { accessToken } = await getServerTokens();

  if (!accessToken) {
    redirect("/login");
  }

  if (requiredRoles && requiredRoles.length > 0) {
    const profile = await fetchServerProfile(accessToken);
    const roles = profile?.roles ?? [];
    const hasRole = requiredRoles.some((role) => roles.includes(role));

    // Only redirect when we successfully verified with the backend. If the
    // backend is unreachable, allow rendering and let the client guard decide.
    if (profile && !hasRole) {
      redirect("/404");
    }
  }
}
