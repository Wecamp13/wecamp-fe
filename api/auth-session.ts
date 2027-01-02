import axios from "axios";
import { AuthService } from "./auth-service";
import { useAuthStore } from "@/stores/use-auth-store";
import { bindVaccinationSearch } from "@/features/vaccinations/utils/vaccination-search-session";
import queryClient from "@/api/query-client";
import { normalizeRoles } from "@/features/auth/utils/get-redirect-path";
import type { UserProfile, UserRole } from "@/features/profile/types/profile-user.types";

const BASE_URL = process.env.NEXT_PUBLIC_API_URL;

const axiosAuth = axios.create({
  baseURL: BASE_URL,
  timeout: 30000,
});

export interface AuthSession {
  user: UserProfile;
  roles: UserRole[];
  accessToken: string;
  refreshToken: string;
}

const USER_QUERY_KEYS = [
  ["profile", "identity"],
  ["user-profile"],
  ["roles"],
  ["notifications"],
  ["vaccinations"],
  ["dashboard"],
];

// Incremented whenever the session is explicitly replaced or cleared. Async
// operations capture this value so an older restore/refresh cannot overwrite
// a newly established session.
let sessionVersion = 0;
let refreshPromise: Promise<string> | null = null;

export function getSessionVersion(): number {
  return sessionVersion;
}

function isCurrentSessionVersion(version: number): boolean {
  return version === sessionVersion;
}

function getErrorStatus(error: unknown): number | undefined {
  if (typeof error !== "object" || error === null) return undefined;

  const candidate = error as {
    response?: { status?: unknown };
    status?: unknown;
    statusCode?: unknown;
    message?: unknown;
  };

  if (typeof candidate.response?.status === "number") {
    return candidate.response.status;
  }

  if (typeof candidate.status === "number") {
    return candidate.status;
  }

  if (typeof candidate.statusCode === "number") {
    return candidate.statusCode;
  }

  if (
    typeof candidate.message === "string" &&
    /^\d{3}$/.test(candidate.message)
  ) {
    return Number(candidate.message);
  }

  return undefined;
}

export function isInvalidSessionError(error: unknown): boolean {
  const status = getErrorStatus(error);
  return status === 400 || status === 401 || status === 403;
}

// ========================
// TOKEN ACCESS
// ========================

export function getAccessToken(): string | undefined {
  return AuthService.getAccessToken();
}

export function getRefreshToken(): string | undefined {
  return AuthService.getRefreshToken();
}

// ========================
// SESSION CLEARING
// ========================

export function clearAuthSession(): void {
  sessionVersion += 1;
  // Drop any in-flight refresh so a new session starts clean. The old promise
  // still settles, but its finally block only clears itself.
  refreshPromise = null;

  AuthService.clearTokens();
  useAuthStore.getState().clearAuth();
  for (const key of USER_QUERY_KEYS) {
    queryClient.removeQueries({ queryKey: key });
  }
}

// ========================
// SESSION REVALIDATION
// ========================

export interface RefreshSessionOptions {
  /**
   * Rotate the access/refresh tokens before fetching the profile. Backend
   * role guards read roles from the JWT claims, so this is required after a
   * mutation that changes the user's roles (e.g. clinic registration) even
   * when the current access token has not expired yet.
   */
  forceRefreshToken?: boolean;
}

/**
 * Re-fetches the authenticated user's latest profile (including roles) from
 * `GET /api/profile` and synchronizes it with the auth store without clearing
 * the session on failure. Used after state-changing operations (e.g. clinic
 * registration) that may alter the user's roles on the backend.
 *
 * Returns the refreshed session, or `null` when revalidation cannot complete.
 * Unlike `restoreSession`, a failed revalidation never logs the user out or
 * marks the store unauthenticated; the caller decides how to surface the error.
 */
export async function refreshSession(
  options: RefreshSessionOptions = {}
): Promise<AuthSession | null> {
  const version = getSessionVersion();
  let accessToken = AuthService.getAccessToken();
  const refreshToken = AuthService.getRefreshToken();

  if (!accessToken || !refreshToken) {
    return null;
  }

  const setResult = (user: UserProfile, token: string): AuthSession | null => {
    if (!isCurrentSessionVersion(version)) {
      return null;
    }

    const roles = normalizeRoles(user.roles);
    bindVaccinationSearch(user.id);
    useAuthStore.getState().setSession(user, roles);
    // Keep the identity query in sync immediately; the caller invalidates
    // related queries so any mounted consumers also refetch from the backend.
    queryClient.setQueryData(["profile", "identity"], {
      id: user.id,
      roles,
    });
    return {
      user,
      roles,
      accessToken: token,
      refreshToken: AuthService.getRefreshToken() ?? refreshToken,
    };
  };

  if (options.forceRefreshToken) {
    try {
      accessToken = await refreshAccessToken();
      if (!isCurrentSessionVersion(version)) {
        return null;
      }
    } catch {
      // Keep the existing session and tokens intact when token rotation
      // fails; the caller surfaces the synchronization failure.
      return null;
    }
  }

  try {
    const user = await fetchCurrentUser(accessToken);
    return setResult(user, accessToken);
  } catch (error) {
    if (!isCurrentSessionVersion(version)) {
      return null;
    }

    // Only an expired access token (401) warrants a refresh. Network failures
    // and 5xx responses preserve the existing session.
    if (getErrorStatus(error) !== 401) {
      return null;
    }
  }

  try {
    const newAccessToken = await refreshAccessToken();
    if (!isCurrentSessionVersion(version)) {
      return null;
    }

    const user = await fetchCurrentUser(newAccessToken);
    return setResult(user, newAccessToken);
  } catch {
    // Preserve the existing session if revalidation fails; the caller handles
    // the UX. Never clear or mark the session unauthenticated here.
    return null;
  }
}

// ========================
// REFRESH ACCESS TOKEN
// ========================

async function fetchRefreshToken(expectedVersion: number): Promise<string> {
  const refreshToken = AuthService.getRefreshToken();
  if (!refreshToken) {
    throw new Error("No refresh token");
  }

  const { data } = await axios.post<{
    data?: { access_token?: string; refresh_token?: string };
  }>(`${BASE_URL}/api/auth/refresh`, { refresh_token: refreshToken });

  // A new login/logout happened while the refresh request was in flight.
  // Never let the stale response overwrite the newer session's tokens.
  if (!isCurrentSessionVersion(expectedVersion)) {
    throw new Error("Stale session refresh");
  }

  const newAccessToken = data?.data?.access_token;
  if (!newAccessToken) {
    throw new Error("Invalid refresh token response");
  }

  const newRefreshToken = data.data?.refresh_token ?? refreshToken;
  AuthService.saveTokens(newAccessToken, newRefreshToken);

  return newAccessToken;
}

export function refreshAccessToken(): Promise<string> {
  if (refreshPromise) {
    return refreshPromise;
  }

  const version = sessionVersion;
  const request = fetchRefreshToken(version);
  const tracked = request.finally(() => {
    if (refreshPromise === tracked) {
      refreshPromise = null;
    }
  });

  refreshPromise = tracked;
  return tracked;
}

// ========================
// CURRENT USER
// ========================

async function fetchCurrentUser(accessToken: string): Promise<UserProfile> {
  const { data } = await axiosAuth.get<{ data: UserProfile }>("/api/profile", {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });
  const user = data?.data;
  if (!user) {
    throw new Error("Invalid current-user response");
  }
  return user;
}

export async function restoreSession(): Promise<AuthSession | null> {
  const version = sessionVersion;
  const accessToken = AuthService.getAccessToken();
  const refreshToken = AuthService.getRefreshToken();

  if (!accessToken || !refreshToken) {
    if (isCurrentSessionVersion(version)) {
      useAuthStore.getState().setUnauthenticated();
    }
    return null;
  }

  const setResult = (user: UserProfile, token: string): AuthSession | null => {
    if (!isCurrentSessionVersion(version)) {
      return null;
    }

    const roles = normalizeRoles(user.roles);
    bindVaccinationSearch(user.id);
    useAuthStore.getState().setSession(user, roles);
    return {
      user,
      roles,
      accessToken: token,
      refreshToken: AuthService.getRefreshToken() ?? refreshToken,
    };
  };

  const setUnauthenticatedIfCurrent = () => {
    if (isCurrentSessionVersion(version)) {
      useAuthStore.getState().setUnauthenticated();
    }
  };

  try {
    const user = await fetchCurrentUser(accessToken);
    return setResult(user, accessToken);
  } catch (error) {
    if (!isCurrentSessionVersion(version)) {
      return null;
    }

    // Only an expired/invalid access token (401) warrants a refresh. 403,
    // network failures and 5xx responses must not refresh or clear the session.
    if (getErrorStatus(error) !== 401) {
      setUnauthenticatedIfCurrent();
      return null;
    }
  }

  try {
    const newAccessToken = await refreshAccessToken();
    if (!isCurrentSessionVersion(version)) {
      return null;
    }

    const user = await fetchCurrentUser(newAccessToken);
    return setResult(user, newAccessToken);
  } catch (error) {
    if (!isCurrentSessionVersion(version)) {
      return null;
    }

    if (isInvalidSessionError(error)) {
      clearAuthSession();
    } else {
      // Preserve tokens/session on network errors and 5xx responses.
      setUnauthenticatedIfCurrent();
    }
    return null;
  }
}
