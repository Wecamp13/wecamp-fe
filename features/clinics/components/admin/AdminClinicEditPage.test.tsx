import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, describe, expect, it, vi } from "vitest";

import axiosClient from "@/api/axios-client";
import en from "@/messages/en.json";

import type { Clinic } from "../../types/clinic.types";
import { AdminClinicEditPage } from "./AdminClinicEditPage";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
}));

vi.mock("@/api/axios-client", () => ({
  default: { get: vi.fn(), patch: vi.fn() },
}));

vi.mock("../clinic-register/ClinicLogoUpload", () => ({
  default: function ClinicLogoUploadMock() {
    return <div>Clinic logo</div>;
  },
}));

const get = vi.mocked(axiosClient.get);

const clinic: Clinic = {
  id: "10000000-0000-4000-8000-000000000001",
  name: "Sunrise Pet Clinic",
  description: "Full-service companion animal clinic",
  phone: "0901234567",
  email: "clinic@example.com",
  address: "18 Nguyen Hue, District 1",
  city: "Ho Chi Minh City",
  latitude: 10.75,
  longitude: 106.7,
  logo_url: null,
  is_active: false,
  created_at: "2026-01-01T00:00:00.000Z",
  updated_at: "2026-01-02T00:00:00.000Z",
};

function show(clinicId: string) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  render(
    <NextIntlClientProvider locale="en" messages={en} timeZone="UTC">
      <QueryClientProvider client={client}>
        <AdminClinicEditPage clinicId={clinicId} />
      </QueryClientProvider>
    </NextIntlClientProvider>,
  );
}

afterEach(() => {
  cleanup();
  get.mockReset();
});

describe("AdminClinicEditPage", () => {
  it("loads clinic detail with the ADMIN token instead of skipAuth", async () => {
    get.mockResolvedValue({
      data: { code: 200, message: "Success", data: clinic },
    });
    show(clinic.id);

    expect(await screen.findByDisplayValue("Sunrise Pet Clinic")).toBeInTheDocument();
    expect(get).toHaveBeenCalledWith(`/api/clinics/${clinic.id}`, {
      signal: expect.any(AbortSignal),
      skipAuth: false,
    });
  });

  it("shows an invalid-link message and does not fetch a malformed id", () => {
    show("not-a-clinic-id");

    expect(screen.getByRole("alert")).toHaveTextContent(
      "This clinic link is invalid.",
    );
    expect(get).not.toHaveBeenCalled();
  });
});
