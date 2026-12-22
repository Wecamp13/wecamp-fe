import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { AuthLoginResponse } from "../types/auth.types";
import LoginForm from "./LoginForm";

const { replace, saveTokens, login, mutateSpy } = vi.hoisted(() => ({
  replace: vi.fn(),
  saveTokens: vi.fn(),
  login: vi.fn(),
  mutateSpy: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace }),
  useSearchParams: () => new URLSearchParams(),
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

function buildResponse(roleNames: string[]): AuthLoginResponse {
  return {
    code: 200,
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

  expect(screen.getByPlaceholderText("email.placeholder")).toHaveValue(
    "customer@example.com"
  );
  expect(screen.getByPlaceholderText("password.placeholder")).toHaveValue(
    "password123"
  );

  const form = screen.getByRole("button", { name: "submit" }).closest("form")!;
  fireEvent.submit(form);

  await waitFor(() => {
    expect(mutateSpy).toHaveBeenCalledTimes(1);
  });
}

describe("LoginForm role redirect", () => {
  beforeEach(() => {
    replace.mockReset();
    saveTokens.mockReset();
    login.mockReset();
    mutateSpy.mockReset();
  });

  it.each<[string[], string]>([
    [["ADMIN"], "/admin/dashboard"],
    [["CLINIC_ADMIN"], "/clinic/dashboard"],
    [["CUSTOMER"], "/clinics"],
    [["CLINIC_ADMIN", "CUSTOMER"], "/clinic/dashboard"],
    [["ADMIN", "CUSTOMER"], "/admin/dashboard"],
    [["CUSTOMER", "CLINIC_ADMIN", "ADMIN"], "/admin/dashboard"],
    [[], "/clinics"],
  ])("redirects %j to %s", async (roleNames, expected) => {
    login.mockResolvedValueOnce(buildResponse(roleNames));

    renderLoginForm();
    await submitLogin();

    expect(login).toHaveBeenCalledTimes(1);
    await waitFor(() => {
      expect(replace).toHaveBeenCalledWith(expected);
    });
    expect(saveTokens).toHaveBeenCalledWith("access-token", "refresh-token");
  });
});