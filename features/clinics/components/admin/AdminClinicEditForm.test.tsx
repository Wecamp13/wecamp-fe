import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { Activity } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import axiosClient from "@/api/axios-client";
import { toast } from "@/components/ui/toast";
import en from "@/messages/en.json";
import viMessages from "@/messages/vi.json";

import type { Clinic } from "../../types/clinic.types";
import { AdminClinicEditForm } from "./AdminClinicEditForm";

const push = vi.hoisted(() => vi.fn());

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
}));

vi.mock("@/api/axios-client", () => ({
  default: { patch: vi.fn() },
}));

vi.mock("@/components/ui/toast", () => ({
  toast: { add: vi.fn() },
}));

vi.mock("../clinic-register/ClinicLogoUpload", () => ({
  default: function ClinicLogoUploadMock() {
    return <div>Clinic logo</div>;
  },
}));

vi.mock("../clinic-register/ClinicLocationPicker", () => ({
  default: function ClinicLocationPickerMock({
    latitude,
    longitude,
    onChange,
  }: {
    latitude: number | undefined;
    longitude: number | undefined;
    onChange: (
      latitude: number | undefined,
      longitude: number | undefined,
    ) => void;
  }) {
    return (
      <div>
        <p>Clinic location map</p>
        <p>
          Selected coordinates: {latitude ?? "none"}, {longitude ?? "none"}
        </p>
        <button type="button" onClick={() => onChange(10.8, 106.8)}>
          Select clinic location
        </button>
      </div>
    );
  },
}));

const patch = vi.mocked(axiosClient.patch);
const toastAdd = vi.mocked(toast.add);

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

function show(locale: "en" | "vi" = "en") {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  render(
    <NextIntlClientProvider
      locale={locale}
      messages={locale === "en" ? en : viMessages}
      timeZone="UTC"
    >
      <QueryClientProvider client={client}>
        <AdminClinicEditForm clinic={clinic} />
      </QueryClientProvider>
    </NextIntlClientProvider>,
  );
}

afterEach(() => {
  cleanup();
  patch.mockReset();
  push.mockReset();
  toastAdd.mockReset();
});

describe("AdminClinicEditForm", () => {
  it("prefills the form from the loaded clinic", () => {
    show();

    expect(screen.getByLabelText(/Clinic name/)).toHaveValue("Sunrise Pet Clinic");
    expect(screen.getByLabelText("City")).toHaveValue("Ho Chi Minh City");
    expect(screen.getByLabelText("Phone")).toHaveValue("0901234567");
    expect(
      screen.getByText("Selected coordinates: 10.75, 106.7"),
    ).toBeInTheDocument();
  });

  it("uses a map picker instead of manual latitude and longitude inputs", () => {
    show();

    expect(screen.getByText("Clinic location map")).toBeInTheDocument();
    expect(screen.queryByLabelText("Latitude")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Longitude")).not.toBeInTheDocument();
  });

  it("blocks submit when the clinic name is missing", async () => {
    show();

    fireEvent.change(screen.getByLabelText(/Clinic name/), {
      target: { value: "" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

    expect(await screen.findByText("Enter the clinic name.")).toBeInTheDocument();
    expect(patch).not.toHaveBeenCalled();
    expect(push).not.toHaveBeenCalled();
  });

  it("cancels without saving and returns to the admin list", () => {
    show();

    fireEvent.change(screen.getByLabelText("City"), {
      target: { value: "Hue" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

    expect(patch).not.toHaveBeenCalled();
    expect(push).toHaveBeenCalledWith("/admin/clinics");
  });

  it("restores saved clinic coordinates after an unsaved map selection is cancelled and the preserved form is shown again", () => {
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
    });
    const view = (mode: "visible" | "hidden") => (
      <NextIntlClientProvider locale="en" messages={en} timeZone="UTC">
        <QueryClientProvider client={client}>
          <Activity mode={mode}>
            <AdminClinicEditForm clinic={clinic} />
          </Activity>
        </QueryClientProvider>
      </NextIntlClientProvider>
    );

    const { rerender } = render(view("visible"));

    fireEvent.click(screen.getByRole("button", { name: "Select clinic location" }));
    expect(
      screen.getByText("Selected coordinates: 10.8, 106.8"),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(patch).not.toHaveBeenCalled();

    rerender(view("hidden"));
    rerender(view("visible"));

    expect(
      screen.getByText("Selected coordinates: 10.75, 106.7"),
    ).toBeInTheDocument();
  });

  it("saves profile fields without is_active and returns to the admin list", async () => {
    patch.mockResolvedValue({
      data: { code: 200, message: "Success", data: { ...clinic, city: "Hue" } },
    });
    show();

    fireEvent.change(screen.getByLabelText("City"), {
      target: { value: "Hue" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() => {
      expect(patch).toHaveBeenCalledWith(
        `/api/clinics/${clinic.id}`,
        expect.objectContaining({
          name: "Sunrise Pet Clinic",
          city: "Hue",
          phone: "0901234567",
          latitude: 10.75,
          longitude: 106.7,
        }),
      );
    });
    expect(patch.mock.calls[0]?.[1]).not.toHaveProperty("is_active");
    expect(toastAdd).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "success",
        description: "Clinic updated successfully.",
      }),
    );
    expect(push).toHaveBeenCalledWith("/admin/clinics");
  });

  it("submits coordinates selected on the map picker", async () => {
    patch.mockResolvedValue({
      data: { code: 200, message: "Success", data: { ...clinic } },
    });
    show();

    fireEvent.click(screen.getByRole("button", { name: "Select clinic location" }));
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() => {
      expect(patch).toHaveBeenCalledWith(
        `/api/clinics/${clinic.id}`,
        expect.objectContaining({
          name: "Sunrise Pet Clinic",
          latitude: 10.8,
          longitude: 106.8,
        }),
      );
    });
    expect(patch.mock.calls[0]?.[1]).not.toHaveProperty("is_active");
  });

  it("renders Vietnamese labels and required-name validation", async () => {
    show("vi");

    expect(
      screen.getByRole("button", { name: "Lưu thay đổi" }),
    ).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/Tên phòng khám/), {
      target: { value: "" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Lưu thay đổi" }));
    expect(await screen.findByText("Nhập tên phòng khám.")).toBeInTheDocument();
  });
});
