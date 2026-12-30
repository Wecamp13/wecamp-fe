import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, describe, expect, it, vi } from "vitest";

import axiosClient from "@/api/axios-client";
import { ApiError } from "@/lib/errors";
import en from "@/messages/en.json";
import type { Clinic } from "../../types/clinic.types";
import { ClinicAdminClinicAssignmentGate } from "./ClinicAdminClinicAssignmentGate";

vi.mock("@/api/axios-client", () => ({
  default: { get: vi.fn() },
}));

const get = vi.mocked(axiosClient.get);

const clinic: Clinic = {
  id: "10000000-0000-4000-8000-000000000001",
  name: "Sunrise Pet Clinic",
  description: null,
  phone: null,
  email: null,
  address: null,
  city: null,
  latitude: null,
  longitude: null,
  logo_url: null,
  is_active: true,
  created_at: "2026-01-01T00:00:00.000Z",
  updated_at: "2026-01-02T00:00:00.000Z",
};

function respond(items: Clinic[]) {
  return {
    data: {
      code: 200,
      message: "Success",
      data: {
        items,
        meta: { total: items.length, page: 1, limit: -1, total_pages: 1 },
      },
    },
  };
}

function show(clinicId = clinic.id) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  render(
    <NextIntlClientProvider locale="en" messages={en} timeZone="UTC">
      <QueryClientProvider client={client}>
        <ClinicAdminClinicAssignmentGate clinicId={clinicId}>
          <p>Protected services</p>
        </ClinicAdminClinicAssignmentGate>
      </QueryClientProvider>
    </NextIntlClientProvider>,
  );
}

afterEach(() => {
  cleanup();
  get.mockReset();
});

describe("ClinicAdminClinicAssignmentGate", () => {
  it("renders content after confirming the clinic is assigned", async () => {
    get.mockResolvedValue(respond([clinic]));

    show();

    expect(await screen.findByText("Protected services")).toBeInTheDocument();
    expect(get).toHaveBeenCalledWith("/api/clinics/assigned", {
      params: { page: 1, limit: -1, sort_by: "name", sort_order: "ASC" },
      signal: expect.any(AbortSignal),
    });
  });

  it("blocks content when the clinic is not assigned", async () => {
    get.mockResolvedValue(respond([]));

    show();

    expect(
      await screen.findByRole("alert"),
    ).toHaveTextContent(en.clinicServices.assignmentGate.notAssigned);
    expect(screen.queryByText("Protected services")).not.toBeInTheDocument();
  });

  it("retries after a verification error", async () => {
    get
      .mockRejectedValueOnce(new ApiError("Request failed", 500))
      .mockResolvedValue(respond([clinic]));

    show();

    fireEvent.click(await screen.findByRole("button", { name: "Try again" }));

    expect(await screen.findByText("Protected services")).toBeInTheDocument();
  });

  it("rejects an invalid clinic id", async () => {
    get.mockResolvedValue(respond([clinic]));

    show("not-a-uuid");

    expect(screen.getByRole("alert")).toHaveTextContent(
      en.clinicServices.assignmentGate.invalidClinic,
    );
    expect(screen.queryByText("Protected services")).not.toBeInTheDocument();
  });
});
