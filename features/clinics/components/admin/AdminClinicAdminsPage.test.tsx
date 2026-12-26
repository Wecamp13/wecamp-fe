import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, describe, expect, it, vi } from "vitest";

import axiosClient from "@/api/axios-client";
import { ApiError } from "@/lib/errors";
import en from "@/messages/en.json";
import viMessages from "@/messages/vi.json";

import type {
  Clinic,
  ClinicAdminListData,
  ClinicAdminListItem,
} from "../../types/clinic.types";
import { AdminClinicAdminsPage } from "./AdminClinicAdminsPage";

vi.mock("@/api/axios-client", () => ({
  default: { get: vi.fn(), delete: vi.fn() },
}));

vi.mock("@/components/ui/toast", () => ({
  toast: { add: vi.fn() },
}));

const get = vi.mocked(axiosClient.get);
const del = vi.mocked(axiosClient.delete);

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

const assignedAdmin: ClinicAdminListItem = {
  user_id: "20000000-0000-4000-8000-000000000010",
  clinic_id: clinic.id,
  joined_at: "2026-01-03T00:00:00.000Z",
  email: "partner@example.com",
  full_name: "Clinic Administrator",
  phone: "0900000002",
  avatar_url: null,
};

const secondAdmin: ClinicAdminListItem = {
  ...assignedAdmin,
  user_id: "20000000-0000-4000-8000-000000000011",
  email: "second@example.com",
  full_name: "Second Administrator",
  phone: null,
};

function clinicResponse(data: Clinic = clinic) {
  return { data: { code: 200, message: "Success", data } };
}

function adminsResponse(data: ClinicAdminListData) {
  return { data: { code: 200, message: "Success", data } };
}

function mockClinicAndAdmins(
  admins: ClinicAdminListData,
  clinicData: Clinic = clinic,
) {
  get.mockImplementation((url) => {
    if (typeof url === "string" && url.endsWith("/admins")) {
      return Promise.resolve(adminsResponse(admins));
    }
    return Promise.resolve(clinicResponse(clinicData));
  });
}

function show(clinicId: string, locale: "en" | "vi" = "en") {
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
        <AdminClinicAdminsPage clinicId={clinicId} />
      </QueryClientProvider>
    </NextIntlClientProvider>,
  );
}

afterEach(() => {
  cleanup();
  get.mockReset();
  del.mockReset();
});

describe("AdminClinicAdminsPage", () => {
  it("loads assigned admins with page and limit and keeps ADMIN token auth", async () => {
    mockClinicAndAdmins({
      items: [assignedAdmin],
      meta: { total: 1, page: 1, limit: 10, total_pages: 1 },
    });
    show(clinic.id);

    expect(await screen.findByText("Clinic Administrator")).toBeInTheDocument();
    expect(screen.getByText("partner@example.com")).toBeInTheDocument();
    expect(screen.getByText("0900000002")).toBeInTheDocument();
    expect(screen.getByText("Sunrise Pet Clinic")).toBeInTheDocument();
    expect(screen.getByText("Active")).toBeInTheDocument();
    expect(get).toHaveBeenCalledWith(`/api/clinics/${clinic.id}`, {
      signal: expect.any(AbortSignal),
      skipAuth: false,
    });
    expect(get).toHaveBeenCalledWith(`/api/clinics/${clinic.id}/admins`, {
      params: {
        page: 1,
        limit: 10,
        sort_by: "joined_at",
        sort_order: "DESC",
      },
      signal: expect.any(AbortSignal),
    });
    expect(
      screen.getByRole("button", { name: "Assign administrator" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Remove Clinic Administrator" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Edit Sunrise Pet Clinic" }),
    ).toHaveAttribute("href", `/admin/clinics/${clinic.id}/edit`);
  });

  it("opens the assign dialog for this clinic", async () => {
    mockClinicAndAdmins({
      items: [],
      meta: { total: 0, page: 1, limit: 10, total_pages: 0 },
    });
    show(clinic.id);

    fireEvent.click(
      await screen.findByRole("button", { name: "Assign administrator" }),
    );

    expect(
      await screen.findByRole("dialog", { name: "Assign administrator" }),
    ).toHaveTextContent("Sunrise Pet Clinic");
  });

  it("removes the chosen administrator and refreshes the list", async () => {
    mockClinicAndAdmins({
      items: [assignedAdmin, secondAdmin],
      meta: { total: 2, page: 1, limit: 10, total_pages: 1 },
    });
    del.mockImplementation(() => {
      mockClinicAndAdmins({
        items: [assignedAdmin],
        meta: { total: 1, page: 1, limit: 10, total_pages: 1 },
      });
      return Promise.resolve({
        data: { code: 200, message: "Success", data: null },
      });
    });
    show(clinic.id);

    fireEvent.click(
      await screen.findByRole("button", { name: "Remove Second Administrator" }),
    );
    expect(await screen.findByRole("alertdialog")).toHaveTextContent(
      "Second Administrator (second@example.com)",
    );
    expect(del).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Remove" }));

    await waitFor(() => {
      expect(screen.queryByRole("alertdialog")).toBeNull();
      expect(
        screen.queryByRole("button", { name: "Remove Second Administrator" }),
      ).toBeNull();
    });
    expect(del).toHaveBeenCalledExactlyOnceWith(
      `/api/clinics/${clinic.id}/admins/${secondAdmin.user_id}`,
    );
    expect(screen.getByText("1 administrator")).toBeInTheDocument();
    expect(screen.getByText("Clinic Administrator")).toBeInTheDocument();
  });

  it("returns to the previous page after removing its last administrator", async () => {
    let removed = false;
    get.mockImplementation((url, config) => {
      if (typeof url !== "string" || !url.endsWith("/admins")) {
        return Promise.resolve(clinicResponse());
      }
      const page = (config as { params: { page: number } }).params.page;
      const total = removed ? 10 : 11;
      return Promise.resolve(
        adminsResponse({
          items: page === 1 ? [assignedAdmin] : removed ? [] : [secondAdmin],
          meta: { total, page, limit: 10, total_pages: removed ? 1 : 2 },
        }),
      );
    });
    del.mockImplementation(() => {
      removed = true;
      return Promise.resolve({
        data: { code: 200, message: "Success", data: null },
      });
    });
    show(clinic.id);
    await screen.findByText("Clinic Administrator");
    fireEvent.click(screen.getByRole("button", { name: "Go to next page" }));

    fireEvent.click(
      await screen.findByRole("button", { name: "Remove Second Administrator" }),
    );
    fireEvent.click(await screen.findByRole("button", { name: "Remove" }));

    expect(await screen.findByText("10 administrators")).toBeInTheDocument();
    expect(screen.getByText("Clinic Administrator")).toBeInTheDocument();
  });

  it("shows an empty assignment list", async () => {
    mockClinicAndAdmins({
      items: [],
      meta: { total: 0, page: 1, limit: 10, total_pages: 0 },
    });
    show(clinic.id);

    expect(
      await screen.findByText("This clinic has no assigned administrators."),
    ).toBeInTheDocument();
  });

  it("shows inactive clinic status while still listing assigned admins", async () => {
    mockClinicAndAdmins(
      {
        items: [assignedAdmin],
        meta: { total: 1, page: 1, limit: 10, total_pages: 1 },
      },
      { ...clinic, is_active: false },
    );
    show(clinic.id);

    expect(await screen.findByText("Clinic Administrator")).toBeInTheDocument();
    expect(screen.getByText("Inactive")).toBeInTheDocument();
  });

  it("requests the next page of assigned admins", async () => {
    get.mockImplementation((url, config) => {
      if (typeof url === "string" && url.endsWith("/admins")) {
        const page = (config as { params?: { page?: number } } | undefined)
          ?.params?.page;
        if (page === 2) {
          return Promise.resolve(
            adminsResponse({
              items: [secondAdmin],
              meta: { total: 11, page: 2, limit: 10, total_pages: 2 },
            }),
          );
        }
        return Promise.resolve(
          adminsResponse({
            items: [assignedAdmin],
            meta: { total: 11, page: 1, limit: 10, total_pages: 2 },
          }),
        );
      }
      return Promise.resolve(clinicResponse());
    });
    show(clinic.id);
    await screen.findByText("Clinic Administrator");

    fireEvent.click(screen.getByRole("button", { name: "Go to next page" }));

    expect(await screen.findByText("Second Administrator")).toBeInTheDocument();
    expect(get).toHaveBeenCalledWith(`/api/clinics/${clinic.id}/admins`, {
      params: {
        page: 2,
        limit: 10,
        sort_by: "joined_at",
        sort_order: "DESC",
      },
      signal: expect.any(AbortSignal),
    });
  });

  it("shows a missing clinic error and does not invent assignment rows", async () => {
    get.mockRejectedValue(new ApiError("Clinic not found.", 404));
    show(clinic.id);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "This clinic is not available.",
    );
    expect(screen.queryByText("Clinic Administrator")).toBeNull();
  });

  it("retries after a list error", async () => {
    get.mockImplementation((url) => {
      if (typeof url === "string" && url.endsWith("/admins")) {
        return Promise.reject(new ApiError("Unavailable", 400));
      }
      return Promise.resolve(clinicResponse());
    });
    show(clinic.id);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Could not load clinic administrators.",
    );

    mockClinicAndAdmins({
      items: [assignedAdmin],
      meta: { total: 1, page: 1, limit: 10, total_pages: 1 },
    });
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));

    expect(await screen.findByText("Clinic Administrator")).toBeInTheDocument();
  });

  it("shows an invalid-link message and does not fetch a malformed id", () => {
    show("not-a-clinic-id");

    expect(screen.getByRole("alert")).toHaveTextContent(
      "This clinic link is invalid.",
    );
    expect(get).not.toHaveBeenCalled();
  });

  it("renders Vietnamese labels and the empty assignment state", async () => {
    mockClinicAndAdmins({
      items: [],
      meta: { total: 0, page: 1, limit: 10, total_pages: 0 },
    });
    show(clinic.id, "vi");

    expect(
      await screen.findByRole("heading", { name: "Quản trị viên phòng khám" }),
    ).toBeInTheDocument();
    expect(
      await screen.findByText(
        "Phòng khám này chưa có quản trị viên được phân công.",
      ),
    ).toBeInTheDocument();
  });
});
