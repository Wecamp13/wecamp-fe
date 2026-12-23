import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { UserProfile, UserRole } from "@/features/profile/types/profile-user.types";
import { useAuthStore } from "@/stores/use-auth-store";

import Login from "@/app/(auth)/login/page";
import type { AuthLoginResponse } from "../types/auth.types";

const {
  replace,
  post,
  saveTokens,
  clearAuthSession,
  restoreSession,
  searchParams,
} = vi.hoisted(() => ({
  replace: vi.fn(),
  post: vi.fn(),
  saveTokens: vi.fn(),
  clearAuthSession: vi.fn(),
  restoreSession: vi.fn(),
  searchParams: { value: "" },
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace }),
  useSearchParams: () => new URLSearchParams(searchParams.value),
}));

vi.mock("next/image", () => ({
  __esModule: true,
  default: ({ src, alt }: { src: string; alt: string }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} />
  ),
}));

vi.mock("next-intl", () => ({
  useTranslations: () => (key: string) => key,
}));

vi.mock("@/api/axios-client", () => ({
  default: { post },
}));

vi.mock("@/api/auth-service", () => ({
  AuthService: { saveTokens },
}));

vi.mock("@/api/auth-session", () => ({
  clearAuthSession,
  restoreSession,
}));

const createUser = (roles: UserRole[] = []): UserProfile => ({
  id: "user-1",
  email: "user@example.com",
  full_name: "User",
  phone: "0901234567",
  avatar_url: null,
  roles,
  created_at: "2026-01-01T00:00:00.000Z",
  updated_at: "2026-01-01T00:00:00.000Z",
});

// Mirrors POST /api/auth/login: user.roles are objects with a name field.
function buildLoginResponse(roleNames: string[]): AuthLoginResponse {
  return {
    code: 201,
    message: "Success",
    data: {
      access_token: "access-token",
      refresh_token: "refresh-token",
      user: {
        id: "user-1",
        created_at: "2026-01-01T00:00:00.000Z",
        updated_at: "2026-01-01T00:00:00.000Z",
        deleted_at: null,
        email: "user@example.com",
        full_name: "User",
        phone: "0901234567",
        avatar_url: null,
        is_active: true,
        roles: roleNames.map((name) => ({
          id: `role-${name}`,
          created_at: "2026-01-01T00:00:00.000Z",
          updated_at: "2026-01-01T00:00:00.000Z",
          deleted_at: null,
          name,
          description: "",
        })),
      },
    },
  };
}

function renderLoginRoute() {
  const queryClient = new QueryClient({
    defaultOptions: { mutations: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <Login />
    </QueryClientProvider>
  );
}

async function submitLogin() {
  await screen.findByPlaceholderText("email.placeholder");

  fireEvent.change(screen.getByPlaceholderText("email.placeholder"), {
    target: { value: "user@example.com" },
  });
  fireEvent.change(screen.getByPlaceholderText("password.placeholder"), {
    target: { value: "password123" },
  });

  const form = screen.getByRole("button", { name: "submit" }).closest("form")!;
  fireEvent.submit(form);
}

function mockProfileRoles(roles: UserRole[]) {
  restoreSession.mockImplementation(async () => {
    const user = createUser(roles);
    useAuthStore.getState().setSession(user, roles);
    return {
      user,
      roles,
      accessToken: "access-token",
      refreshToken: "refresh-token",
    };
  });
}

afterEach(cleanup);

const ROLE_CASES: Array<[UserRole[], string]> = [
  [["ADMIN"], "/admin/dashboard"],
  [["CLINIC_ADMIN"], "/clinic-admin/dashboard"],
  [["CUSTOMER"], "/clinics"],
  [["ADMIN", "CLINIC_ADMIN"], "/admin/dashboard"],
  [["ADMIN", "CUSTOMER"], "/admin/dashboard"],
  [["CLINIC_ADMIN", "CUSTOMER"], "/clinic-admin/dashboard"],
  [["CUSTOMER", "CLINIC_ADMIN", "ADMIN"], "/admin/dashboard"],
  [[], "/clinics"],
];

describe("login route post-login navigation", () => {
  beforeEach(() => {
    replace.mockReset();
    post.mockReset();
    saveTokens.mockReset();
    clearAuthSession.mockReset();
    restoreSession.mockReset();
    searchParams.value = "";
    useAuthStore.getState().clearAuth();
    clearAuthSession.mockImplementation(() => {
      useAuthStore.getState().clearAuth();
    });
  });

  it.each(ROLE_CASES)(
    "navigates %j to %s exactly once using /api/profile roles",
    async (profileRoles, expected) => {
      // Login payload carries different role objects; /api/profile wins.
      post.mockResolvedValueOnce({
        data: buildLoginResponse(profileRoles.length ? ["CUSTOMER"] : []),
      });
      mockProfileRoles(profileRoles);

      renderLoginRoute();
      await submitLogin();

      await waitFor(() => {
        expect(replace).toHaveBeenCalledWith(expected);
      });
      await new Promise((resolve) => setTimeout(resolve, 50));

      expect(replace).toHaveBeenCalledTimes(1);
      expect(replace).not.toHaveBeenCalledWith("/profile");
      expect(clearAuthSession).toHaveBeenCalledTimes(1);
      expect(saveTokens).toHaveBeenCalledWith("access-token", "refresh-token");
    }
  );

  it("preserves an authorized next destination for the role", async () => {
    searchParams.value = "next=%2Fcustomer%2Fpets%3Ftab%3Dall";
    post.mockResolvedValueOnce({ data: buildLoginResponse(["CUSTOMER"]) });
    mockProfileRoles(["CUSTOMER"]);

    renderLoginRoute();
    await submitLogin();

    await waitFor(() => {
      expect(replace).toHaveBeenCalledWith("/customer/pets?tab=all");
    });
    expect(replace).toHaveBeenCalledTimes(1);
  });

  it("rejects an unauthorized next destination and uses role landing", async () => {
    searchParams.value = "next=%2Fadmin%2Fdashboard";
    post.mockResolvedValueOnce({ data: buildLoginResponse(["CUSTOMER"]) });
    mockProfileRoles(["CUSTOMER"]);

    renderLoginRoute();
    await submitLogin();

    await waitFor(() => {
      expect(replace).toHaveBeenCalledWith("/clinics");
    });
    expect(replace).not.toHaveBeenCalledWith("/admin/dashboard");
  });

  it("rejects an unsafe external next destination", async () => {
    searchParams.value = "next=%2F%2Fevil.com";
    post.mockResolvedValueOnce({ data: buildLoginResponse(["ADMIN"]) });
    mockProfileRoles(["ADMIN"]);

    renderLoginRoute();
    await submitLogin();

    await waitFor(() => {
      expect(replace).toHaveBeenCalledWith("/admin/dashboard");
    });
    expect(replace).not.toHaveBeenCalledWith("//evil.com");
  });

  it.each(ROLE_CASES)(
    "ignores next=/profile for %j and lands on %s",
    async (profileRoles, expected) => {
      searchParams.value = "next=%2Fprofile";
      post.mockResolvedValueOnce({ data: buildLoginResponse(profileRoles) });
      mockProfileRoles(profileRoles);

      renderLoginRoute();
      await submitLogin();

      await waitFor(() => {
        expect(replace).toHaveBeenCalledWith(expected);
      });
      await new Promise((resolve) => setTimeout(resolve, 50));

      expect(replace).toHaveBeenCalledTimes(1);
      expect(replace).not.toHaveBeenCalledWith("/profile");
    }
  );
});
