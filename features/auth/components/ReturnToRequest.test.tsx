import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import axiosClient from "@/api/axios-client";
import { AuthService } from "@/api/auth-service";
import { restoreSession } from "@/api/auth-session";
import { PetRegistrationForm } from "@/features/pets/components/PetRegistrationForm";
import en from "@/messages/en.json";

import LoginForm from "./LoginForm";
import RegisterForm from "./RegisterForm";

const { replace, search } = vi.hoisted(() => ({
  replace: vi.fn(),
  search: { value: "" },
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace, bfcacheId: "" }),
  useSearchParams: () => new URLSearchParams(search.value),
}));
vi.mock("@/api/axios-client", () => ({
  default: { get: vi.fn(), post: vi.fn() },
}));
vi.mock("@/api/auth-session", () => ({
  clearAuthSession: vi.fn(),
  restoreSession: vi.fn(),
}));
vi.mock("@/features/profile/hooks/use-profile-identity", () => ({
  useProfileIdentity: () => ({ data: { id: "user-1", roles: ["CUSTOMER"] } }),
}));

const get = vi.mocked(axiosClient.get);
const post = vi.mocked(axiosClient.post);

const page =
  "/clinics/10000000-0000-4000-8000-000000000001/services/20000000-0000-4000-8000-000000000007";
const next = `?next=${encodeURIComponent(page)}`;
const pet = {
  id: "30000000-0000-4000-8000-000000000001",
  name: "Milo",
  species: "Dog",
  breed: null,
  gender: null,
  date_of_birth: null,
  weight: null,
  color: null,
  notes: null,
  avatar_url: null,
};

function show(form: ReactNode, query = "") {
  search.value = query;
  render(
    <NextIntlClientProvider locale="en" messages={en}>
      <QueryClientProvider client={new QueryClient()}>
        {form}
      </QueryClientProvider>
    </NextIntlClientProvider>,
  );
}

function type(name: string, value: string) {
  fireEvent.change(document.getElementById(name)!, {
    target: { value },
  });
}

function register() {
  type("full_name", "Mai Tran");
  type("email", "mai@example.com");
  type("phone", "0901234567");
  type("password", "Passw0rd");
  type("confirm_password", "Passw0rd");
  fireEvent.submit(document.querySelector("form")!);
}

const tokens = { access_token: "access", refresh_token: "refresh" };

beforeEach(() => {
  vi.spyOn(AuthService, "saveTokens").mockImplementation(() => {});
  get.mockResolvedValue({ data: { data: { name: "Vaccination" } } });
  post.mockImplementation(async (url) => ({
    data: { code: 201, message: "Created", data: url === "/api/pets" ? pet : tokens },
  }));
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.clearAllMocks();
});

describe("register", () => {
  it("signs the new user in when they came from a visit request", async () => {
    vi.mocked(restoreSession).mockResolvedValue({} as never);
    show(<RegisterForm />, next);
    expect(
      await screen.findByText(/requesting a visit for Vaccination/),
    ).toBeInTheDocument();

    register();

    await waitFor(() => expect(restoreSession).toHaveBeenCalled());
    expect(post).toHaveBeenLastCalledWith("/api/auth/login", {
      email: "mai@example.com",
      password: "Passw0rd",
    });
    expect(AuthService.saveTokens).toHaveBeenCalledWith("access", "refresh");
    // The register page itself redirects once the session is set.
    expect(replace).not.toHaveBeenCalled();
  });

  it("keeps the return page when signing in fails", async () => {
    post.mockImplementation(async (url) => {
      if (url === "/api/auth/login") throw new Error("offline");
      return { data: {} };
    });
    show(<RegisterForm />, next);

    register();

    await waitFor(() => expect(replace).toHaveBeenCalledWith(`/login${next}`));
  });

  it("still opens the login page without a return page", async () => {
    show(<RegisterForm />);
    expect(screen.queryByText(/requesting a visit/)).not.toBeInTheDocument();

    register();

    await waitFor(() => expect(replace).toHaveBeenCalledWith("/login"));
    expect(post).toHaveBeenCalledOnce();
  });
});

it("keeps the return page in the links between login and register", () => {
  show(<LoginForm />, next);
  expect(document.querySelector('a[href^="/register"]')).toHaveAttribute(
    "href",
    `/register${next}`,
  );
  cleanup();

  show(<RegisterForm />, next);
  expect(document.querySelector('a[href^="/login"]')).toHaveAttribute(
    "href",
    `/login${next}`,
  );
});

describe("add pet", () => {
  async function save() {
    type("name", "Milo");
    fireEvent.click(screen.getByLabelText(/^Species/));
    fireEvent.click(await screen.findByRole("option", { name: "Dog" }));
    fireEvent.submit(document.querySelector("form")!);
    await waitFor(() => expect(replace).toHaveBeenCalled());
  }

  it("returns to the visit request with the new pet", async () => {
    show(<PetRegistrationForm />, next);
    expect(
      screen.getByRole("link", { name: "Back to your request" }),
    ).toHaveAttribute("href", page);

    await save();

    expect(replace).toHaveBeenCalledExactlyOnceWith(`${page}?pet=${pet.id}`);
  });

  it.each(["", "?next=//evil.example", "?next=/customer/appointments"])(
    "returns to My pets with %j",
    async (query) => {
      show(<PetRegistrationForm />, query);

      await save();

      expect(replace).toHaveBeenCalledExactlyOnceWith("/customer/pets");
    },
  );
});
