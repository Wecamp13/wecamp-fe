import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, describe, expect, it, vi } from "vitest";

import axiosClient from "@/api/axios-client";
import { ApiError } from "@/lib/errors";
import en from "@/messages/en.json";
import viMessages from "@/messages/vi.json";

import type { Clinic } from "../../types/clinic.types";
import { ClinicAdminClinicListPage } from "./ClinicAdminClinicListPage";

vi.mock("@/api/axios-client", () => ({
  default: { get: vi.fn() },
}));

const get = vi.mocked(axiosClient.get);

const sunrise: Clinic = {
  id: "10000000-0000-4000-8000-000000000001",
  name: "Sunrise Pet Clinic",
  description: null,
  phone: "0901234567",
  email: "clinic@example.com",
  address: null,
  city: "Hue",
  latitude: null,
  longitude: null,
  logo_url: null,
  is_active: true,
  created_at: "2026-01-01T00:00:00.000Z",
  updated_at: "2026-01-02T00:00:00.000Z",
};
const closed: Clinic = {
  ...sunrise,
  id: "10000000-0000-4000-8000-000000000002",
  name: "Closed Night Clinic",
  is_active: false,
};

function respond(items: Clinic[]) {
  return {
    data: {
      code: 200,
      message: "Success",
      data: {
        items,
        meta: { total: items.length, page: 1, limit: 10, total_pages: 1 },
      },
    },
  };
}

function show(locale: "en" | "vi" = "en") {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  render(
    <NextIntlClientProvider
      locale={locale}
      messages={locale === "en" ? en : viMessages}
      timeZone="UTC"
    >
      <QueryClientProvider client={client}>
        <ClinicAdminClinicListPage />
      </QueryClientProvider>
    </NextIntlClientProvider>,
  );
}

afterEach(() => {
  cleanup();
  get.mockReset();
});

describe("ClinicAdminClinicListPage", () => {
  it("lists assigned clinics with services links and edit only for active ones", async () => {
    get.mockResolvedValue(respond([sunrise, closed]));
    show();

    expect(
      await screen.findByRole("link", { name: "Edit Sunrise Pet Clinic" }),
    ).toHaveAttribute("href", `/clinic-admin/clinics/${sunrise.id}/edit`);
    const sunriseServices = screen.getByRole("link", {
      name: "Manage services of Sunrise Pet Clinic",
    });
    expect(sunriseServices).toHaveAttribute(
      "href",
      `/clinic-admin/clinics/${sunrise.id}/services`,
    );
    expect(sunriseServices.querySelector("svg")).toHaveClass(
      "lucide-clipboard-list",
    );
    expect(
      screen.getByRole("link", {
        name: "Manage services of Closed Night Clinic",
      }),
    ).toHaveAttribute(
      "href",
      `/clinic-admin/clinics/${closed.id}/services`,
    );
    expect(get).toHaveBeenCalledWith("/api/clinics/assigned", {
      params: { page: 1, limit: 10, sort_by: "name", sort_order: "ASC" },
      signal: expect.any(AbortSignal),
    });
    expect(screen.getByText("Closed Night Clinic")).toBeInTheDocument();
    expect(
      screen.getByText("Cannot be edited while inactive"),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("link")).toHaveLength(3);
    expect(
      screen.queryByRole("link", { name: /administrators/i }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /delete|activate/i }),
    ).not.toBeInTheDocument();
  });

  it("explains an empty assignment list", async () => {
    get.mockResolvedValue(respond([]));
    show();

    expect(
      await screen.findByText(
        "You are not assigned to any clinic yet. Contact a system administrator.",
      ),
    ).toBeInTheDocument();
  });

  it("retries after a load error", async () => {
    get
      .mockRejectedValueOnce(new ApiError("Request failed", 500))
      .mockResolvedValue(respond([sunrise]));
    show();

    fireEvent.click(await screen.findByRole("button", { name: "Try again" }));

    expect(await screen.findByText("Sunrise Pet Clinic")).toBeInTheDocument();
  });

  it("renders Vietnamese copy", async () => {
    get.mockResolvedValue(respond([sunrise]));
    show("vi");

    expect(
      screen.getByRole("heading", { name: "Phòng khám của tôi" }),
    ).toBeInTheDocument();
    expect(await screen.findByText("1 phòng khám")).toBeInTheDocument();
  });
});
