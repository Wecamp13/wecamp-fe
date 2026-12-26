import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, describe, expect, it, vi } from "vitest";

import axiosClient from "@/api/axios-client";
import { ApiError } from "@/lib/errors";
import en from "@/messages/en.json";

import type { Clinic } from "../../types/clinic.types";
import { ChangeClinicStatusDialog } from "./ChangeClinicStatusDialog";

vi.mock("@/api/axios-client", () => ({
  default: { patch: vi.fn() },
}));

vi.mock("@/components/ui/toast", () => ({
  toast: { add: vi.fn() },
}));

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

function show(current: Clinic, onOpenChange = vi.fn()) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  render(
    <NextIntlClientProvider locale="en" messages={en} timeZone="UTC">
      <QueryClientProvider client={client}>
        <ChangeClinicStatusDialog
          open
          clinic={current}
          onOpenChange={onOpenChange}
        />
      </QueryClientProvider>
    </NextIntlClientProvider>,
  );

  return onOpenChange;
}

afterEach(() => {
  cleanup();
  patch.mockReset();
});

describe("ChangeClinicStatusDialog", () => {
  it("sends a boolean is_active payload when deactivating", async () => {
    const onOpenChange = show(clinic);
    patch.mockResolvedValue({
      data: {
        code: 200,
        message: "Success",
        data: { ...clinic, is_active: false },
      },
    });

    fireEvent.click(screen.getByRole("button", { name: "Deactivate clinic" }));

    await waitFor(() => {
      expect(patch).toHaveBeenCalledWith(`/api/clinics/${clinic.id}/status`, {
        is_active: false,
      });
    });
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("keeps the dialog open when the status update fails", async () => {
    const onOpenChange = show(clinic);
    patch.mockRejectedValue(new ApiError("Not found", 404));

    fireEvent.click(screen.getByRole("button", { name: "Deactivate clinic" }));

    await waitFor(() => {
      expect(patch).toHaveBeenCalled();
    });
    expect(onOpenChange).not.toHaveBeenCalledWith(false);
    expect(
      screen.getByRole("heading", { name: "Deactivate clinic" }),
    ).toBeInTheDocument();
  });
});
