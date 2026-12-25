import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, describe, expect, it, vi } from "vitest";

import axiosClient from "@/api/axios-client";
import { ApiError } from "@/lib/errors";
import en from "@/messages/en.json";
import viMessages from "@/messages/vi.json";

import type { Clinic } from "../../types/clinic.types";
import { ClinicAdminClinicEditPage } from "./ClinicAdminClinicEditPage";

const push = vi.hoisted(() => vi.fn());

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
}));

vi.mock("@/api/axios-client", () => ({
  default: { get: vi.fn(), patch: vi.fn() },
}));

vi.mock("@/components/ui/toast", () => ({
  toast: { add: vi.fn() },
}));

vi.mock("../clinic-register/ClinicLogoUpload", () => ({
  default: function ClinicLogoUploadMock() {
    return <div>Clinic logo</div>;
  },
}));

const get = vi.mocked(axiosClient.get);
const patch = vi.mocked(axiosClient.patch);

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

function respond(data: Clinic) {
  return { data: { code: 200, message: "Success", data } };
}

function show(clinicId = clinic.id, locale: "en" | "vi" = "en") {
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
        <ClinicAdminClinicEditPage clinicId={clinicId} />
      </QueryClientProvider>
    </NextIntlClientProvider>,
  );
}

async function changeCityAndSave(city: string) {
  fireEvent.change(await screen.findByLabelText("City"), {
    target: { value: city },
  });
  fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
}

afterEach(() => {
  cleanup();
  get.mockReset();
  patch.mockReset();
  push.mockReset();
});

describe("ClinicAdminClinicEditPage", () => {
  it("prefills the profile without status, delete or assignment controls", async () => {
    get.mockResolvedValue(respond(clinic));
    show();

    expect(await screen.findByLabelText(/Clinic name/)).toHaveValue(
      "Sunrise Pet Clinic",
    );
    expect(
      screen.queryByRole("button", { name: /activate|delete/i }),
    ).not.toBeInTheDocument();
    expect(screen.getAllByRole("link")).toHaveLength(1);
    expect(
      screen.getByRole("link", { name: "Back to my clinics" }),
    ).toHaveAttribute("href", "/clinic-admin/clinics");
    expect(screen.queryByText("Active")).not.toBeInTheDocument();
  });

  it("saves profile fields only, stays on the page and shows the saved values", async () => {
    get
      .mockResolvedValueOnce(respond(clinic))
      .mockResolvedValue(respond({ ...clinic, city: "Hue" }));
    patch.mockResolvedValue(respond({ ...clinic, city: "Hue" }));
    show();

    await changeCityAndSave("Hue");

    await waitFor(() => {
      expect(patch).toHaveBeenCalledWith(
        `/api/clinics/${clinic.id}`,
        expect.objectContaining({ name: "Sunrise Pet Clinic", city: "Hue" }),
      );
    });
    expect(patch.mock.calls[0]?.[1]).not.toHaveProperty("is_active");
    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: "Discard changes" }),
      ).toBeDisabled();
    });
    expect(screen.getByLabelText("City")).toHaveValue("Hue");
    expect(push).not.toHaveBeenCalled();
  });

  it("discards unsaved changes without leaving the page", async () => {
    get.mockResolvedValue(respond(clinic));
    show();

    fireEvent.change(await screen.findByLabelText("City"), {
      target: { value: "Hue" },
    });
    const discard = screen.getByRole("button", { name: "Discard changes" });
    await waitFor(() => expect(discard).toBeEnabled());
    fireEvent.click(discard);

    expect(screen.getByLabelText("City")).toHaveValue("Ho Chi Minh City");
    expect(patch).not.toHaveBeenCalled();
    expect(push).not.toHaveBeenCalled();
  });

  it.each([
    [400, "Some clinic details are not valid. Check the form and try again."],
    [403, "You are not assigned to this clinic, so you cannot edit it."],
    [404, "This clinic no longer exists."],
    [500, "Could not update the clinic. Please try again."],
  ])("keeps the typed values and explains a %i save error", async (status, message) => {
    get.mockResolvedValue(respond(clinic));
    patch.mockRejectedValue(new ApiError("Request failed", status));
    show();

    await changeCityAndSave("Hue");

    expect(await screen.findByText(message)).toBeInTheDocument();
    expect(screen.getByLabelText("City")).toHaveValue("Hue");
  });

  it("explains a missing or inactive clinic without a retry button", async () => {
    get.mockRejectedValue(new ApiError("Not found", 404));
    show();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "This clinic is not available. It may be inactive or no longer exist.",
    );
    expect(
      screen.queryByRole("button", { name: "Try again" }),
    ).not.toBeInTheDocument();
  });

  it("does not fetch a malformed id", () => {
    show("not-a-clinic-id");

    expect(screen.getByRole("alert")).toHaveTextContent(
      "This clinic link is invalid.",
    );
    expect(get).not.toHaveBeenCalled();
  });

  it("renders Vietnamese copy", async () => {
    get.mockResolvedValue(respond(clinic));
    show(clinic.id, "vi");

    expect(
      await screen.findByRole("button", { name: "Bỏ thay đổi" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Sửa hồ sơ phòng khám" }),
    ).toBeInTheDocument();
  });
});
