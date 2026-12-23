import { describe, expect, it, beforeEach, vi, afterEach } from "vitest";
import { renderHook, act, cleanup } from "@testing-library/react";
import { useAuthGuard } from "./use-auth-guard";
import { resolvePostLoginPath } from "../utils/get-redirect-path";
import { useAuthStore } from "@/stores/use-auth-store";
import type { UserProfile, UserRole } from "@/features/profile/types/profile-user.types";

const routerMock = vi.hoisted(() => ({
  replace: vi.fn(),
  push: vi.fn(),
  back: vi.fn(),
}));

const navigationState = vi.hoisted(() => ({
  pathname: "/protected/page",
}));

vi.mock("next/navigation", () => ({
  useRouter: () => routerMock,
  usePathname: () => navigationState.pathname,
  useSearchParams: () => new URLSearchParams(),
}));

const createUser = (): UserProfile => ({
  id: "u1",
  email: "u1@example.com",
  full_name: "User",
  phone: "0900000000",
  avatar_url: null,
  roles: [],
  created_at: "2026-01-01T00:00:00.000Z",
  updated_at: "2026-01-01T00:00:00.000Z",
});

const resetRouter = () => {
  routerMock.replace.mockReset();
  routerMock.push.mockReset();
};

afterEach(() => {
  cleanup();
});

describe("useAuthGuard route access policy", () => {
  beforeEach(() => {
    resetRouter();
    navigationState.pathname = "/protected/page";
    useAuthStore.getState().clearAuth();
  });

  it("does not redirect while status is loading", () => {
    useAuthStore.getState().setLoading();
    renderHook(() => useAuthGuard(["ADMIN"]));
    expect(routerMock.replace).not.toHaveBeenCalled();
  });

  it("redirects unauthenticated users to /login with a sanitized return URL", () => {
    useAuthStore.getState().setUnauthenticated();
    renderHook(() => useAuthGuard(["ADMIN"]));

    expect(routerMock.replace).toHaveBeenCalledWith(
      "/login?next=%2Fprotected%2Fpage",
    );
    expect(routerMock.replace).not.toHaveBeenCalledWith("/404");
  });

  it("sends unauthenticated /profile visits to login without landing there after login", () => {
    navigationState.pathname = "/profile";
    useAuthStore.getState().setUnauthenticated();
    renderHook(() => useAuthGuard());

    expect(routerMock.replace).toHaveBeenCalledWith(
      "/login?next=%2Fprofile",
    );

    // The login route parses `next=/profile` from the URL and must ignore it,
    // landing each role on its own dashboard instead of the shared profile page.
    expect(resolvePostLoginPath(["ADMIN"], "/profile")).toBe("/admin/dashboard");
    expect(resolvePostLoginPath(["CLINIC_ADMIN"], "/profile")).toBe(
      "/clinic-admin/dashboard",
    );
    expect(resolvePostLoginPath(["CUSTOMER"], "/profile")).toBe("/clinics");
  });

  it("redirects to /404 when a required role is missing", () => {
    useAuthStore.getState().setSession(createUser(), ["CUSTOMER"]);
    renderHook(() => useAuthGuard(["ADMIN"]));

    expect(routerMock.replace).toHaveBeenCalledWith("/404");
  });

  it("allows a user with the required role", () => {
    useAuthStore.getState().setSession(createUser(), ["ADMIN"]);
    renderHook(() => useAuthGuard(["ADMIN"]));

    expect(routerMock.replace).not.toHaveBeenCalled();
  });

  it("allows ADMIN to access customer routes via multi-role membership", () => {
    useAuthStore
      .getState()
      .setSession(createUser(), ["ADMIN", "CUSTOMER"] as UserRole[]);
    renderHook(() => useAuthGuard(["CUSTOMER"]));

    expect(routerMock.replace).not.toHaveBeenCalled();
  });

  it("does not grant ADMIN implicit clinic-admin access", () => {
    useAuthStore.getState().setSession(createUser(), ["ADMIN"]);
    renderHook(() => useAuthGuard(["CLINIC_ADMIN"]));

    expect(routerMock.replace).toHaveBeenCalledWith("/404");
  });

  it("allows all authenticated roles on (share) with no required roles", () => {
    useAuthStore.getState().setSession(createUser(), ["CUSTOMER"]);
    renderHook(() => useAuthGuard());

    expect(routerMock.replace).not.toHaveBeenCalled();
  });

  it("uses .replace (not .push) to avoid history pollution", () => {
    useAuthStore.getState().setUnauthenticated();
    renderHook(() => useAuthGuard());
    expect(routerMock.replace).toHaveBeenCalled();
    expect(routerMock.push).not.toHaveBeenCalled();
  });

  it("re-evaluates when roles change", () => {
    useAuthStore.getState().setSession(createUser(), ["CUSTOMER"]);
    renderHook(() => useAuthGuard(["ADMIN"]));

    expect(routerMock.replace).toHaveBeenCalledWith("/404");

    resetRouter();
    act(() => {
      useAuthStore.getState().setSession(createUser(), ["ADMIN"]);
    });
    // After gaining the required role, the guard must not redirect again.
    expect(routerMock.replace).not.toHaveBeenCalled();
  });
});
