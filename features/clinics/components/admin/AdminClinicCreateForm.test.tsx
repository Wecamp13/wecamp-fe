import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, describe, expect, it, vi } from "vitest";

import axiosClient from "@/api/axios-client";
import { toast } from "@/components/ui/toast";
import en from "@/messages/en.json";
import viMessages from "@/messages/vi.json";

import type { Clinic } from "../../types/clinic.types";
import { AdminClinicCreateForm } from "./AdminClinicCreateForm";

const push = vi.hoisted(() => vi.fn());

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
}));

vi.mock("@/api/axios-client", () => ({
  default: { post: vi.fn() },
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
        <button type="button" onClick={() => onChange(10.75, 106.7)}>
          Select clinic location
        </button>
      </div>
    );
  },
}));

const post = vi.mocked(axiosClient.post);
const toastAdd = vi.mocked(toast.add);

const createdClinic: Clinic = {
  id: "10000000-0000-4000-8000-000000000099",
  name: "Sunrise Pet Clinic",
  description: null,
  phone: null,
  email: null,
  address: null,
  city: "Hue",
  latitude: null,
  longitude: null,
  logo_url: null,
  is_active: true,
  created_at: "2026-01-01T00:00:00.000Z",
  updated_at: "2026-01-01T00:00:00.000Z",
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
        <AdminClinicCreateForm />
      </QueryClientProvider>
    </NextIntlClientProvider>,
  );
}

afterEach(() => {
  cleanup();
  post.mockReset();
  push.mockReset();
  toastAdd.mockReset();
});

describe("AdminClinicCreateForm", () => {
  it("blocks submit when the clinic name is missing", async () => {
    show();

    fireEvent.click(screen.getByRole("button", { name: "Create clinic" }));

    expect(await screen.findByText("Enter the clinic name.")).toBeInTheDocument();
    expect(post).not.toHaveBeenCalled();
    expect(push).not.toHaveBeenCalled();
  });

  it("uses a map picker instead of manual latitude and longitude inputs", () => {
    show();

    expect(screen.getByText("Clinic location map")).toBeInTheDocument();
    expect(screen.queryByLabelText("Latitude")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Longitude")).not.toBeInTheDocument();
  });

  it("creates a clinic with live API fields and returns to the admin list", async () => {
    post.mockResolvedValue({
      data: { code: 201, message: "Created", data: createdClinic },
    });
    show();

    fireEvent.change(screen.getByLabelText(/Clinic name/), {
      target: { value: "Sunrise Pet Clinic" },
    });
    fireEvent.change(screen.getByLabelText("City"), {
      target: { value: "Hue" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Create clinic" }));

    await waitFor(() => {
      expect(post).toHaveBeenCalledWith("/api/clinics", {
        name: "Sunrise Pet Clinic",
        city: "Hue",
      });
    });
    expect(toastAdd).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "success",
        description: "Clinic created successfully.",
      }),
    );
    expect(push).toHaveBeenCalledWith("/admin/clinics");
  });

  it("submits coordinates selected on the map picker", async () => {
    post.mockResolvedValue({
      data: { code: 201, message: "Created", data: createdClinic },
    });
    show();

    fireEvent.change(screen.getByLabelText(/Clinic name/), {
      target: { value: "Sunrise Pet Clinic" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Select clinic location" }));
    fireEvent.click(screen.getByRole("button", { name: "Create clinic" }));

    await waitFor(() => {
      expect(post).toHaveBeenCalledWith("/api/clinics", {
        name: "Sunrise Pet Clinic",
        latitude: 10.75,
        longitude: 106.7,
      });
    });
  });

  it("renders Vietnamese labels and required-name validation", async () => {
    show("vi");

    expect(
      screen.getByRole("button", { name: "Tạo phòng khám" }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Tạo phòng khám" }));
    expect(await screen.findByText("Nhập tên phòng khám.")).toBeInTheDocument();
  });
});
