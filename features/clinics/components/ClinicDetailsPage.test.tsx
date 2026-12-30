import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, describe, expect, it, vi } from "vitest";

import axiosClient from "@/api/axios-client";
import { ApiError } from "@/lib/errors";
import en from "@/messages/en.json";
import viMessages from "@/messages/vi.json";

import type { Clinic, ClinicService } from "../types/clinic.types";
import ClinicDetailsPage from "./ClinicDetailsPage";

vi.hoisted(() => {
  process.env.NEXT_PUBLIC_CARTO_API_KEY = "test-key";
});

vi.mock("@/api/axios-client", () => ({ default: { get: vi.fn() } }));

const get = vi.mocked(axiosClient.get);

const clinic: Clinic = {
  id: "10000000-0000-4000-8000-000000000001",
  name: "Sunrise Pet Clinic",
  description: "Full-service companion animal clinic",
  phone: "090 123 4567",
  email: "clinic@example.com",
  address: "18 Nguyen Hue, District 1",
  city: "Ho Chi Minh City",
  latitude: 10.7769,
  longitude: 106.7009,
  logo_url: "https://example.com/clinic.jpg",
  is_active: true,
  created_at: "2026-01-01T00:00:00.000Z",
  updated_at: "2026-01-02T00:00:00.000Z",
};

const service: ClinicService = {
  id: "20000000-0000-4000-8000-000000000007",
  clinic_id: clinic.id,
  name: "Vaccination",
  description: "Routine vaccination for dogs and cats",
  symptoms: null,
  price: 350000,
  duration_minutes: 20,
  is_active: true,
};

function mockApi({
  clinicResult = clinic,
  services = [service],
  totalPages = 1,
}: {
  clinicResult?: Clinic | Error;
  services?: ClinicService[];
  totalPages?: number;
} = {}) {
  get.mockImplementation((url, config) => {
    if (String(url).includes("/services")) {
      const page = (config?.params as { page?: number } | undefined)?.page ?? 1;
      return Promise.resolve({
        data: {
          code: 200,
          message: "Success",
          data: {
            items: services,
            meta: {
              page,
              limit: 10,
              total: services.length,
              total_pages: totalPages,
            },
          },
        },
      });
    }
    return clinicResult instanceof Error
      ? Promise.reject(clinicResult)
      : Promise.resolve({
          data: { code: 200, message: "Success", data: clinicResult },
        });
  });
}

function show(clinicId = clinic.id, locale: "en" | "vi" = "en") {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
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
  it("shows the full clinic information from the public API", async () => {
    mockApi();
    show();

    expect(
      await screen.findByRole("heading", { level: 1, name: clinic.name }),
    ).toBeInTheDocument();
    expect(get).toHaveBeenCalledWith(`/api/clinics/${clinic.id}`, {
      signal: expect.any(AbortSignal),
      skipAuth: true,
    });
    expect(screen.getByRole("link", { name: "Clinics" })).toHaveAttribute(
      "href",
      "/clinics",
    );
    expect(
      screen.getByRole("img", { name: "Photo of Sunrise Pet Clinic" }),
    ).toHaveAttribute("src", clinic.logo_url);
    expect(screen.getByText(clinic.description!)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: clinic.phone! })).toHaveAttribute(
      "href",
      "tel:0901234567",
    );
    expect(screen.getByRole("link", { name: clinic.email! })).toHaveAttribute(
      "href",
      "mailto:clinic@example.com",
    );
    expect(
      screen.getByRole("link", { name: "Choose a service to visit" }),
    ).toHaveAttribute("href", "#services");
  });

  it("links each service to its own page with duration and price", async () => {
    mockApi();
    show(clinic.id, "vi");

    expect(
      await screen.findByRole("link", { name: service.name }),
    ).toHaveAttribute(
      "href",
      `/clinics/${clinic.id}/services/${service.id}`,
    );
    expect(screen.getByText("20 phút")).toBeInTheDocument();
    expect(screen.getByText(/350\.000/)).toBeInTheDocument();
  });

  it("requests the next page of services", async () => {
    mockApi({ totalPages: 2 });
    show();

    fireEvent.click(await screen.findByRole("button", { name: "Next page" }));

    expect(await screen.findByText("Page 2/2")).toBeInTheDocument();
  });

  it("shows the empty state for a clinic without services", async () => {
    mockApi({ services: [] });
    show();

    expect(
      await screen.findByText("This clinic has no services available yet."),
    ).toBeInTheDocument();
  });

  it("shows the location on a map with one marker that cannot be moved", async () => {
    mockApi();
    const { container } = show();

    const map = await screen.findByRole("region", {
      name: "Map showing the location of Sunrise Pet Clinic",
    });
    expect(within(map).getByRole("button", { name: "Zoom in" })).toBeVisible();
    const markers = container.querySelectorAll(".leaflet-marker-icon");
    expect(markers).toHaveLength(1);
    expect(markers[0]).not.toHaveClass("leaflet-marker-draggable");
  });

  it("shows the address and a message when there are no coordinates", async () => {
    mockApi({ clinicResult: { ...clinic, latitude: null, longitude: null } });
    show();

    const card = (
      await screen.findByRole("heading", { name: "Location" })
    ).closest("section")!;
    expect(
      within(card).getByText("The map is not available for this clinic."),
    ).toBeInTheDocument();
    expect(
      within(card).getByText("18 Nguyen Hue, District 1, Ho Chi Minh City"),
    ).toBeInTheDocument();
  });

  it("replaces a broken clinic image with the fallback", async () => {
    mockApi();
    show();

    fireEvent.error(await screen.findByRole("img", { name: /^Photo of/ }));

    expect(
      screen.queryByRole("img", { name: /^Photo of/ }),
    ).not.toBeInTheDocument();
  });

  it("rejects an invalid id without calling the API", () => {
    show("not-a-uuid");

    expect(screen.getByText("This clinic link is invalid.")).toBeInTheDocument();
    expect(get).not.toHaveBeenCalled();
  });

  it("shows not found for a missing clinic", async () => {
    mockApi({ clinicResult: new ApiError("Not found", 404) });
    show();

    expect(
      await screen.findByText("This clinic is not available."),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Back to clinic list" }),
    ).toHaveAttribute("href", "/clinics");
  });

  it("can retry after the clinic fails to load", async () => {
    mockApi({ clinicResult: new ApiError("Bad request", 422) });
    show();

    const retry = await screen.findByRole("button", { name: "Try again" });
    mockApi();
    fireEvent.click(retry);

    expect(
      await screen.findByRole("heading", { level: 1, name: clinic.name }),
    ).toBeInTheDocument();
  });
});
