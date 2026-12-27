import type { ReactElement } from "react";
import { beforeEach, expect, it, vi } from "vitest";

import Page from "@/app/clinic-admin/notifications/create/page";

const cookie = vi.hoisted(() => {
  process.env.NEXT_PUBLIC_API_URL = "http://api.test";
  return { value: "token" as string | undefined };
});
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: () => (cookie.value ? { value: cookie.value } : undefined),
  }),
}));
vi.mock("next/navigation", () => ({
  useRouter: vi.fn(),
  redirect: (path: string) => {
    throw new Error(`redirect ${path}`);
  },
  notFound: () => {
    throw new Error("not found");
  },
}));

type Rendered = ReactElement<{ children: Rendered }> & {
  type: (props: object) => Rendered;
};

// Runs the server part of the page: Suspense > guard > Suspense > check.
async function open() {
  const guard = (Page() as Rendered).props.children;
  const check = guard.type(guard.props).props.children;
  return check.type(check.props);
}

const signedInAs = (...roles: string[]) =>
  vi.stubGlobal("fetch", async () =>
    Response.json({ data: { roles: roles.map((name) => ({ name })) } }),
  );

beforeEach(() => {
  cookie.value = "token";
});

it("opens for a CLINIC_ADMIN, who is a customer too", async () => {
  signedInAs("CUSTOMER", "CLINIC_ADMIN");
  await expect(open()).resolves.toBeTruthy();
});

it.each(["CUSTOMER", "ADMIN"])("does not exist for a %s", async (role) => {
  signedInAs(role);
  await expect(open()).rejects.toThrow("not found");
});

it("asks a visitor to sign in", async () => {
  cookie.value = undefined;
  await expect(open()).rejects.toThrow("redirect /login");
});
