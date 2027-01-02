import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, describe, expect, it, vi } from "vitest";

import axiosClient from "@/api/axios-client";
import { ApiError } from "@/lib/errors";
import en from "@/messages/en.json";
import viMessages from "@/messages/vi.json";

import type { Clinic, ClinicListData } from "../../types/clinic.types";
import { AdminClinicListPage } from "./AdminClinicListPage";

vi.mock("@/api/axios-client", () => ({
  default: { get: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}));

vi.mock("@/components/ui/toast", () => ({
  toast: { add: vi.fn() },
}));

const get = vi.mocked(axiosClient.get);
const patch = vi.mocked(axiosClient.patch);
const del = vi.mocked(axiosClient.delete);

const activeClinic: Clinic = {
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

const inactiveClinic: Clinic = {
  ...activeClinic,
  id: "10000000-0000-4000-8000-000000000002",
  name: "Closed Riverside Clinic",
  city: "Hue",
  phone: null,
  email: null,
  is_active: false,
};

const listData: ClinicListData = {
  items: [activeClinic, inactiveClinic],
  meta: { total: 2, page: 1, limit: 10, total_pages: 1 },
};

function listResponse(data: ClinicListData) {
  return { data: { code: 200, message: "Success", data } };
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
        <AdminClinicListPage />
      </QueryClientProvider>
    </NextIntlClientProvider>,
  );
}

afterEach(() => {
  cleanup();
  get.mockReset();
  patch.mockReset();
  del.mockReset();
});

describe("AdminClinicListPage", () => {
  it("loads the authenticated clinic list and shows inactive clinics", async () => {
    get.mockResolvedValue(listResponse(listData));
    show();

    expect(await screen.findByText("Sunrise Pet Clinic")).toBeInTheDocument();
    expect(screen.getByText("Closed Riverside Clinic")).toBeInTheDocument();
    expect(screen.getByText("Active")).toBeInTheDocument();
    expect(screen.getByText("Inactive")).toBeInTheDocument();
    expect(get).toHaveBeenCalledWith("/api/clinics", {
      params: {
        page: 1,
        limit: 10,
        sort_by: "created_at",
        sort_order: "DESC",
      },
      signal: expect.any(AbortSignal),
      skipAuth: false,
    });
    expect(screen.getByRole("link", { name: "Create clinic" })).toHaveAttribute(
      "href",
      "/admin/clinics/create",
    );
    expect(
      screen.getByRole("link", { name: "View administrators for Sunrise Pet Clinic" }),
    ).toHaveAttribute("href", `/admin/clinics/${activeClinic.id}/admins`);
    expect(
      screen.getByRole("link", { name: "Edit Sunrise Pet Clinic" }),
    ).toHaveAttribute("href", `/admin/clinics/${activeClinic.id}/edit`);
    expect(
      screen.getByRole("button", { name: "Deactivate Sunrise Pet Clinic" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Activate Closed Riverside Clinic" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Delete Sunrise Pet Clinic" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Delete Closed Riverside Clinic" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /assign/i })).toBeNull();
  });

  it("confirms deactivation and refreshes the clinic list status", async () => {
    get.mockResolvedValue(listResponse(listData));
    patch.mockResolvedValue({
      data: {
        code: 200,
        message: "Success",
        data: { ...activeClinic, is_active: false },
      },
    });
    show();
    await screen.findByText("Sunrise Pet Clinic");

    fireEvent.click(
      screen.getByRole("button", { name: "Deactivate Sunrise Pet Clinic" }),
    );
    expect(
      await screen.findByRole("heading", { name: "Deactivate clinic" }),
    ).toBeInTheDocument();

    get.mockResolvedValue(
      listResponse({
        items: [{ ...activeClinic, is_active: false }, inactiveClinic],
        meta: { total: 2, page: 1, limit: 10, total_pages: 1 },
      }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Deactivate clinic" }));

    await waitFor(() => {
      expect(patch).toHaveBeenCalledWith(
        `/api/clinics/${activeClinic.id}/status`,
        { is_active: false },
      );
    });
    expect(
      await screen.findByRole("button", { name: "Activate Sunrise Pet Clinic" }),
    ).toBeInTheDocument();
  });

  it("confirms delete and removes the clinic from the admin list", async () => {
    get.mockResolvedValue(listResponse(listData));
    del.mockResolvedValue({
      data: { code: 200, message: "Success", data: null },
    });
    show();
    await screen.findByText("Sunrise Pet Clinic");

    fireEvent.click(
      screen.getByRole("button", { name: "Delete Sunrise Pet Clinic" }),
    );
    expect(
      await screen.findByRole("heading", { name: "Delete clinic" }),
    ).toBeInTheDocument();
    expect(del).not.toHaveBeenCalled();

    get.mockResolvedValue(
      listResponse({
        items: [inactiveClinic],
        meta: { total: 1, page: 1, limit: 10, total_pages: 1 },
      }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Delete clinic" }));

    await waitFor(() => {
      expect(del).toHaveBeenCalledWith(`/api/clinics/${activeClinic.id}`);
    });
    await waitFor(() => {
      expect(screen.queryByText("Sunrise Pet Clinic")).toBeNull();
    });
    expect(screen.getByText("Closed Riverside Clinic")).toBeInTheDocument();
  });

  it("cancels a clinic delete without calling the API", async () => {
    get.mockResolvedValue(listResponse(listData));
    show();
    await screen.findByText("Sunrise Pet Clinic");

    fireEvent.click(
      screen.getByRole("button", { name: "Delete Sunrise Pet Clinic" }),
    );
    fireEvent.click(await screen.findByRole("button", { name: "Cancel" }));

    expect(del).not.toHaveBeenCalled();
    expect(screen.getByText("Sunrise Pet Clinic")).toBeInTheDocument();
  });

  it("keeps the clinic listed when delete returns not found", async () => {
    get.mockResolvedValue(listResponse(listData));
    del.mockRejectedValue(new ApiError("Clinic not found.", 404));
    show();
    await screen.findByText("Sunrise Pet Clinic");

    fireEvent.click(
      screen.getByRole("button", { name: "Delete Sunrise Pet Clinic" }),
    );
    fireEvent.click(await screen.findByRole("button", { name: "Delete clinic" }));

    expect(
      await screen.findByRole("alert"),
    ).toHaveTextContent("This clinic was not found or has already been deleted.");
    expect(screen.getByText("Sunrise Pet Clinic")).toBeInTheDocument();
  });

  it("cancels a status change without calling the API", async () => {
    get.mockResolvedValue(listResponse(listData));
    show();
    await screen.findByText("Sunrise Pet Clinic");

    fireEvent.click(
      screen.getByRole("button", { name: "Deactivate Sunrise Pet Clinic" }),
    );
    fireEvent.click(await screen.findByRole("button", { name: "Cancel" }));

    expect(patch).not.toHaveBeenCalled();
    expect(
      screen.getByRole("button", { name: "Deactivate Sunrise Pet Clinic" }),
    ).toBeInTheDocument();
  });

  it("searches by clinic name and city without skipAuth", async () => {
    get.mockResolvedValue(listResponse(listData));
    show();
    await screen.findByText("Sunrise Pet Clinic");

    fireEvent.change(screen.getByLabelText("Clinic name"), {
      target: { value: "Sunrise" },
    });
    fireEvent.change(screen.getByLabelText("City"), {
      target: { value: "Hue" },
    });
    fireEvent.click(screen.getByRole("button", { name: en.clinics.admin.search }));

    await waitFor(() => {
      expect(get).toHaveBeenCalledWith("/api/clinics", {
        params: {
          page: 1,
          limit: 10,
          name: "Sunrise",
          city: "Hue",
          sort_by: "created_at",
          sort_order: "DESC",
        },
        signal: expect.any(AbortSignal),
        skipAuth: false,
      });
    });
  });

  it("applies sort options supported by the clinic list API", async () => {
    get.mockResolvedValue(listResponse(listData));
    show();
    await screen.findByText("Sunrise Pet Clinic");

    fireEvent.click(screen.getByRole("combobox", { name: en.clinics.admin.sort }));
    const sortOption = await screen.findByRole("option", { name: en.clinics.admin.name });
    fireEvent.pointerDown(sortOption);
    fireEvent.click(sortOption);
    fireEvent.click(screen.getByRole("combobox", { name: en.clinics.admin.order }));
    const orderOption = await screen.findByRole("option", { name: en.clinics.admin.asc });
    fireEvent.pointerDown(orderOption);
    fireEvent.click(orderOption);
    fireEvent.click(screen.getByRole("button", { name: en.clinics.admin.search }));

    await waitFor(() => {
      expect(get).toHaveBeenCalledWith("/api/clinics", {
        params: {
          page: 1,
          limit: 10,
          sort_by: "name",
          sort_order: "ASC",
        },
        signal: expect.any(AbortSignal),
        skipAuth: false,
      });
    });
  });

  it("requests the next page with authentication still enabled", async () => {
    get.mockResolvedValue(
      listResponse({
        items: [activeClinic],
        meta: { total: 12, page: 1, limit: 10, total_pages: 2 },
      }),
    );
    show();
    await screen.findByText("Sunrise Pet Clinic");

    get.mockResolvedValue(
      listResponse({
        items: [inactiveClinic],
        meta: { total: 12, page: 2, limit: 10, total_pages: 2 },
      }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Go to next page" }));

    expect(await screen.findByText("Closed Riverside Clinic")).toBeInTheDocument();
    expect(get).toHaveBeenCalledWith("/api/clinics", {
      params: {
        page: 2,
        limit: 10,
        sort_by: "created_at",
        sort_order: "DESC",
      },
      signal: expect.any(AbortSignal),
      skipAuth: false,
    });
  });

  it("shows empty, filtered-empty, and retryable error states", async () => {
    get.mockRejectedValueOnce(new ApiError("Unavailable", 500));
    show();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Could not load the clinic list.",
    );

    get.mockResolvedValueOnce(
      listResponse({
        items: [],
        meta: { total: 0, page: 1, limit: 10, total_pages: 0 },
      }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(
      await screen.findByText("No clinics have been created yet."),
    ).toBeInTheDocument();

    get.mockImplementation((_url, config) => {
      const params = (config as { params?: { name?: string } } | undefined)?.params;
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
    fireEvent.change(screen.getByLabelText("Clinic name"), {
      target: { value: "No Match" },
    });
    fireEvent.click(screen.getByRole("button", { name: en.clinics.admin.search }));
    expect(
      await screen.findByText("No clinics match the current filters."),
    ).toBeInTheDocument();
  });

  it("renders Vietnamese labels and inactive status copy", async () => {
    get.mockResolvedValue(listResponse(listData));
    show("vi");

    expect(await screen.findByText("Closed Riverside Clinic")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Quản lý phòng khám" })).toBeInTheDocument();
    expect(screen.getByText("Không hoạt động")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: viMessages.clinics.admin.search })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Ngừng hoạt động Sunrise Pet Clinic" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Xóa Sunrise Pet Clinic" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", {
        name: "Xem quản trị viên của Sunrise Pet Clinic",
      }),
    ).toHaveAttribute("href", `/admin/clinics/${activeClinic.id}/admins`);
  });
});
