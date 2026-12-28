import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, describe, expect, it, vi } from "vitest";

import axiosClient from "@/api/axios-client";
import type { ClinicServicesPage } from "@/features/clinic-services/api/clinic-services-api";
import { ApiError } from "@/lib/errors";
import en from "@/messages/en.json";
import viMessages from "@/messages/vi.json";

import { PUBLIC_CLINIC_SERVICES_PAGE_SIZE } from "../constants/clinic-services";
import type { Clinic } from "../types/clinic.types";
import ClinicDetailsPage from "./ClinicDetailsPage";

vi.mock("@/api/axios-client", () => ({
  default: { get: vi.fn() },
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
  is_active: true,
  created_at: "2026-01-01T00:00:00.000Z",
  updated_at: "2026-01-02T00:00:00.000Z",
};

const emptyServices: ClinicServicesPage = {
  items: [],
  meta: {
    page: 1,
    limit: PUBLIC_CLINIC_SERVICES_PAGE_SIZE,
    total: 0,
    total_pages: 0,
  },
};

function detailResponse(data: Clinic) {
  return { data: { code: 200, message: "Success", data } };
}

function servicesResponse(data: ClinicServicesPage) {
  return { data: { code: 200, message: "Success", data } };
}

function mockClinicApis({
  clinicResult = clinic,
  clinicError,
  services = emptyServices,
  servicesError,
}: {
  clinicResult?: Clinic;
  clinicError?: unknown;
  services?: ClinicServicesPage;
  servicesError?: unknown;
} = {}) {
  get.mockImplementation((url) => {
    if (String(url).includes("/services")) {
      if (servicesError) {
        return Promise.reject(servicesError);
      }
      return Promise.resolve(servicesResponse(services));
    }

    if (clinicError) {
      return Promise.reject(clinicError);
    }

    return Promise.resolve(detailResponse(clinicResult));
  });
}

function show(clinicId = clinic.id, locale: "en" | "vi" = "vi") {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  render(
    <NextIntlClientProvider
      locale={locale}
      messages={locale === "en" ? en : viMessages}
      timeZone="Asia/Ho_Chi_Minh"
    >
      <QueryClientProvider client={client}>
        <ClinicDetailsPage clinicId={clinicId} />
      </QueryClientProvider>
    </NextIntlClientProvider>,
  );
}

afterEach(() => {
  cleanup();
  get.mockReset();
});

describe("ClinicDetailsPage", () => {
  it("loads the public clinic with skipAuth and renders real fields", async () => {
    mockClinicApis();
    show();

    expect(
      await screen.findByRole("heading", { name: clinic.name }),
    ).toBeInTheDocument();
    expect(get).toHaveBeenCalledWith(`/api/clinics/${clinic.id}`, {
      signal: expect.any(AbortSignal),
      skipAuth: true,
    });
    expect(
      screen.getByRole("link", { name: "Quay lại danh sách phòng khám" }),
    ).toHaveAttribute("href", "/clinics");
    expect(screen.getByText(clinic.description!)).toBeInTheDocument();
    expect(screen.getByText("0901234567")).toBeInTheDocument();
    expect(screen.getByText("clinic@example.com")).toBeInTheDocument();
    expect(
      screen.getByText("18 Nguyen Hue, District 1, Ho Chi Minh City"),
    ).toBeInTheDocument();
    expect(screen.getByText("18 Nguyen Hue, District 1")).toBeInTheDocument();
    expect(screen.getByText("Ho Chi Minh City")).toBeInTheDocument();
    expect(screen.queryByText("Khám tổng quát")).not.toBeInTheDocument();
  });

  it("fetches public services for the route clinic id after the profile loads", async () => {
    mockClinicApis({
      services: {
        items: [
          {
            id: "20000000-0000-4000-8000-000000000006",
            clinic_id: clinic.id,
            name: "General Check-up",
            description: "Routine health check and consultation",
            symptoms: "Sốt, nôn",
            price: 200_000,
            duration_minutes: 30,
            is_active: true,
          },
        ],
        meta: {
          page: 1,
          limit: PUBLIC_CLINIC_SERVICES_PAGE_SIZE,
          total: 1,
          total_pages: 1,
        },
      },
    });
    show();

    expect(
      await screen.findByRole("heading", { name: "General Check-up" }),
    ).toBeInTheDocument();
    expect(get).toHaveBeenCalledWith(`/api/clinics/${clinic.id}/services`, {
      params: { page: 1, limit: PUBLIC_CLINIC_SERVICES_PAGE_SIZE },
      signal: expect.any(AbortSignal),
      skipAuth: true,
    });
  });

  it("does not request services when the clinic id is invalid", () => {
    show("not-a-clinic");

    expect(
      screen.getByText("Đường dẫn phòng khám không hợp lệ."),
    ).toBeInTheDocument();
    expect(get).not.toHaveBeenCalled();
    expect(
      screen.getByRole("link", { name: "Quay lại danh sách phòng khám" }),
    ).toHaveAttribute("href", "/clinics");
  });

  it("shows a not-found state when the clinic is missing", async () => {
    mockClinicApis({ clinicError: new ApiError("Not found", 404) });
    show(clinic.id, "en");

    expect(
      await screen.findByText("This clinic is not available."),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Back to clinic list" }),
    ).toHaveAttribute("href", "/clinics");
    expect(
      screen.queryByRole("button", { name: "Try again" }),
    ).not.toBeInTheDocument();
    expect(get).not.toHaveBeenCalledWith(
      `/api/clinics/${clinic.id}/services`,
      expect.anything(),
    );
  });

  it("shows an error state and retries the public clinic request", async () => {
    mockClinicApis({ clinicError: new ApiError("Unavailable", 500) });
    show(clinic.id, "en");

    expect(
      await screen.findByRole("alert", {}, { timeout: 3000 }),
    ).toHaveTextContent("We couldn’t load this clinic. Please try again.");

    mockClinicApis();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));

    expect(
      await screen.findByRole("heading", { name: clinic.name }),
    ).toBeInTheDocument();
    expect(get).toHaveBeenCalledWith(`/api/clinics/${clinic.id}`, {
      signal: expect.any(AbortSignal),
      skipAuth: true,
    });
  });
});
