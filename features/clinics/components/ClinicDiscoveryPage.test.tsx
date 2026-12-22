import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, describe, expect, it, vi } from "vitest";

import axiosClient from "@/api/axios-client";
import { ApiError } from "@/lib/errors";
import en from "@/messages/en.json";
import viMessages from "@/messages/vi.json";

import type { Clinic, ClinicListData } from "../types/clinic.types";
import ClinicDiscoveryPage from "./ClinicDiscoveryPage";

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

const listData: ClinicListData = {
  items: [clinic],
  meta: { total: 1, page: 1, limit: 10, total_pages: 1 },
};

function listResponse(data: ClinicListData) {
  return { data: { code: 200, message: "Success", data } };
}

function show(locale: "en" | "vi" = "vi") {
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
        <ClinicDiscoveryPage />
      </QueryClientProvider>
    </NextIntlClientProvider>,
  );
}

afterEach(() => {
  cleanup();
  get.mockReset();
});

describe("ClinicDiscoveryPage", () => {
  it("loads the public clinic list with page, limit, and skipAuth", async () => {
    get.mockResolvedValue(listResponse(listData));
    show();

    expect(await screen.findByText("Sunrise Pet Clinic")).toBeInTheDocument();
    expect(get).toHaveBeenCalledWith("/api/clinics", {
      params: { page: 1, limit: 10 },
      signal: expect.any(AbortSignal),
      skipAuth: true,
    });
    expect(
      screen.getByRole("link", { name: "Xem phòng khám Sunrise Pet Clinic" }),
    ).toHaveAttribute("href", `/clinics/${clinic.id}`);
    expect(
      screen.getByText("18 Nguyen Hue, District 1, Ho Chi Minh City"),
    ).toBeInTheDocument();
    expect(screen.getByText("0901234567")).toBeInTheDocument();
    expect(screen.queryByText("Khám tổng quát")).not.toBeInTheDocument();
  });

  it("searches by clinic name and city while keeping skipAuth", async () => {
    get.mockResolvedValue(listResponse(listData));
    show();
    await screen.findByText("Sunrise Pet Clinic");

    fireEvent.change(screen.getByLabelText("Tên phòng khám"), {
      target: { value: "Sunrise" },
    });
    fireEvent.change(screen.getByLabelText("Thành phố"), {
      target: { value: "Hue" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Tìm kiếm" }));

    await waitFor(() => {
      expect(get).toHaveBeenCalledWith("/api/clinics", {
        params: { page: 1, limit: 10, name: "Sunrise", city: "Hue" },
        signal: expect.any(AbortSignal),
        skipAuth: true,
      });
    });
  });

  it("shows a filtered empty state and can clear the filters", async () => {
    get.mockImplementation((_url, config) => {
      const params = (config as { params?: { name?: string } } | undefined)
        ?.params;
      if (params?.name === "No Match") {
        return Promise.resolve(
          listResponse({
            items: [],
            meta: { total: 0, page: 1, limit: 10, total_pages: 0 },
          }),
        );
      }
      return Promise.resolve(listResponse(listData));
    });
    show();
    await screen.findByText("Sunrise Pet Clinic");

    fireEvent.change(screen.getByLabelText("Tên phòng khám"), {
      target: { value: "No Match" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Tìm kiếm" }));

    expect(
      await screen.findByText("Không tìm thấy phòng khám phù hợp."),
    ).toBeInTheDocument();

    fireEvent.click(screen.getAllByRole("button", { name: "Xóa bộ lọc" })[0]);

    expect(await screen.findByText("Sunrise Pet Clinic")).toBeInTheDocument();
  });

  it("shows an error state and retries the public list", async () => {
    get.mockRejectedValue(new ApiError("Unavailable", 500));
    show("en");

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "We couldn’t load the clinic list. Please try again.",
    );

    get.mockResolvedValue(listResponse(listData));
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));

    expect(await screen.findByText("Sunrise Pet Clinic")).toBeInTheDocument();
    expect(get).toHaveBeenLastCalledWith("/api/clinics", {
      params: { page: 1, limit: 10 },
      signal: expect.any(AbortSignal),
      skipAuth: true,
    });
  });

  it("requests the next page with skipAuth still enabled", async () => {
    get.mockResolvedValue(
      listResponse({
        items: [clinic],
        meta: { total: 12, page: 1, limit: 10, total_pages: 2 },
      }),
    );
    show();
    await screen.findByText("Sunrise Pet Clinic");

    get.mockResolvedValue(
      listResponse({
        items: [
          {
            ...clinic,
            id: "10000000-0000-4000-8000-000000000002",
            name: "Riverside Animal Care",
          },
        ],
        meta: { total: 12, page: 2, limit: 10, total_pages: 2 },
      }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Trang sau" }));

    expect(await screen.findByText("Riverside Animal Care")).toBeInTheDocument();
    expect(get).toHaveBeenCalledWith("/api/clinics", {
      params: { page: 2, limit: 10 },
      signal: expect.any(AbortSignal),
      skipAuth: true,
    });
  });
});
