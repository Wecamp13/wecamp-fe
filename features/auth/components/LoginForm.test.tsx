import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { UserRole } from "@/features/profile/types/profile-user.types";

import type { AuthLoginResponse } from "../types/auth.types";
import LoginForm from "./LoginForm";

const {
  replace,
  saveTokens,
  login,
  mutateSpy,
  clearAuthSession,
  restoreSession,
  searchParams,
} = vi.hoisted(() => ({
  replace: vi.fn(),
  saveTokens: vi.fn(),
  login: vi.fn(),
  mutateSpy: vi.fn(),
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

vi.mock("@/api/auth-service", () => ({
  AuthService: { saveTokens },
}));

vi.mock("@/api/auth-session", () => ({
  clearAuthSession,
  restoreSession,
}));

vi.mock("../hooks/use-auth", () => ({
  default: () => ({
    useAuthLogin: () => ({
      mutate: (
        _payload: unknown,
        options?: { onSuccess?: (response: unknown) => void }
      ) => {
        mutateSpy();
        login().then((response: AuthLoginResponse) => {
          options?.onSuccess?.(response);
        });
      },
      isPending: false,
    }),
  }),
}));

afterEach(cleanup);

// Mirrors the real POST /api/auth/login payload where roles are objects.
function buildResponse(roleNames: string[]): AuthLoginResponse {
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
        email: "customer@example.com",
        full_name: "Customer",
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

function renderLoginForm() {
  const queryClient = new QueryClient({
    defaultOptions: { mutations: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <LoginForm />
    </QueryClientProvider>
  );
}

async function submitLogin() {
  fireEvent.change(screen.getByPlaceholderText("email.placeholder"), {
    target: { value: "customer@example.com" },
  });
  fireEvent.change(screen.getByPlaceholderText("password.placeholder"), {
    target: { value: "password123" },
  });

  const form = screen.getByRole("button", { name: "submit" }).closest("form")!;
  fireEvent.submit(form);

  await waitFor(() => {
    expect(mutateSpy).toHaveBeenCalledTimes(1);
  });
}

const ROLE_CASES: Array<[UserRole[], string]> = [
  [["ADMIN"], "/admin/dashboard"],
  [["CLINIC_ADMIN"], "/clinic-admin/dashboard"],
  [["CUSTOMER"], "/clinics"],
  [["ADMIN", "CUSTOMER"], "/admin/dashboard"],
  [["ADMIN", "CLINIC_ADMIN"], "/admin/dashboard"],
  [["CLINIC_ADMIN", "CUSTOMER"], "/clinic-admin/dashboard"],
  [["CUSTOMER", "CLINIC_ADMIN", "ADMIN"], "/admin/dashboard"],
  [[], "/clinics"],
];

describe("LoginForm role redirect", () => {
  beforeEach(() => {
    replace.mockReset();
    saveTokens.mockReset();
    login.mockReset();
    mutateSpy.mockReset();
    clearAuthSession.mockReset();
    restoreSession.mockReset();
    searchParams.value = "";
  });

  it.each(ROLE_CASES)(
    "redirects %j to %s using the /api/profile roles",
    async (profileRoles, expected) => {
      // Login payload roles deliberately differ: /api/profile is the source
      // of truth for the post-login destination.
      login.mockResolvedValueOnce(
        buildResponse(profileRoles.length ? ["CUSTOMER"] : [])
      );
      restoreSession.mockResolvedValueOnce({
        roles: profileRoles,
        user: null,
        accessToken: "access-token",
        refreshToken: "refresh-token",
      });

      renderLoginForm();
      await submitLogin();

      expect(login).toHaveBeenCalledTimes(1);
      expect(clearAuthSession).toHaveBeenCalledTimes(1);
      await waitFor(() => {
        expect(replace).toHaveBeenCalledWith(expected);
      });
      expect(saveTokens).toHaveBeenCalledWith("access-token", "refresh-token");
    }
  );

  it("preserves an authorized next destination", async () => {
    searchParams.value = "next=%2Fcustomer%2Fpets%3Ftab%3Dall";
    login.mockResolvedValueOnce(buildResponse(["CUSTOMER"]));
    restoreSession.mockResolvedValueOnce({
      roles: ["CUSTOMER"],
      user: null,
      accessToken: "access-token",
      refreshToken: "refresh-token",
    });

    renderLoginForm();
    await submitLogin();

    await waitFor(() => {
      expect(replace).toHaveBeenCalledWith("/customer/pets?tab=all");
    });
  });

  it("falls back to role landing when next is unauthorized", async () => {
    searchParams.value = "next=%2Fadmin%2Fdashboard";
    login.mockResolvedValueOnce(buildResponse(["CUSTOMER"]));
    restoreSession.mockResolvedValueOnce({
      roles: ["CUSTOMER"],
      user: null,
      accessToken: "access-token",
      refreshToken: "refresh-token",
    });

    renderLoginForm();
    await submitLogin();

    await waitFor(() => {
      expect(replace).toHaveBeenCalledWith("/clinics");
    });
  });

  it.each(ROLE_CASES)(
    "ignores next=/profile for %j and lands on %s",
    async (profileRoles, expected) => {
      searchParams.value = "next=%2Fprofile";
      login.mockResolvedValueOnce(buildResponse(profileRoles));
      restoreSession.mockResolvedValueOnce({
        roles: profileRoles,
        user: null,
        accessToken: "access-token",
        refreshToken: "refresh-token",
      });

      renderLoginForm();
      await submitLogin();

      await waitFor(() => {
        expect(replace).toHaveBeenCalledWith(expected);
      });
      expect(replace).not.toHaveBeenCalledWith("/profile");
    }
  );

  it("does not perform a second redirect that overwrites the landing page", async () => {
    login.mockResolvedValueOnce(buildResponse(["ADMIN"]));
    restoreSession.mockResolvedValueOnce({
      roles: ["ADMIN"],
      user: null,
      accessToken: "access-token",
      refreshToken: "refresh-token",
    });

    renderLoginForm();
    await submitLogin();

    await waitFor(() => {
      expect(replace).toHaveBeenCalledWith("/admin/dashboard");
    });
    await new Promise((resolve) => setTimeout(resolve, 50));

    expect(replace).toHaveBeenCalledTimes(1);
    expect(replace).not.toHaveBeenCalledWith("/profile");
  });
});
