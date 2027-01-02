import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, describe, expect, it, vi } from "vitest";

import axiosClient from "@/api/axios-client";
import { ApiError } from "@/lib/errors";
import en from "@/messages/en.json";
import viMessages from "@/messages/vi.json";

import type { Clinic } from "../../types/clinic.types";
import { DeleteClinicDialog } from "./DeleteClinicDialog";

vi.mock("@/api/axios-client", () => ({
  default: { delete: vi.fn() },
}));

vi.mock("@/components/ui/toast", () => ({
  toast: { add: vi.fn() },
}));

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

function show(
  current: Clinic,
  onOpenChange = vi.fn(),
  onDeleted = vi.fn(),
  locale: "en" | "vi" = "en",
) {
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
        <DeleteClinicDialog
          open
          clinic={current}
          onOpenChange={onOpenChange}
          onDeleted={onDeleted}
        />
      </QueryClientProvider>
    </NextIntlClientProvider>,
  );

  return { onOpenChange, onDeleted };
}

afterEach(() => {
  cleanup();
  del.mockReset();
});

describe("DeleteClinicDialog", () => {
  it("asks for confirmation before deleting and keeps appointment history copy", () => {
    show(clinic);

    expect(
      screen.getByRole("heading", { name: "Delete clinic" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Sunrise Pet Clinic will be hidden from clinic discovery and clinic management. Services, administrator assignments, and appointment history are kept.",
      ),
    ).toBeInTheDocument();
    expect(del).not.toHaveBeenCalled();
  });

  it("deletes the clinic after confirmation", async () => {
    const { onOpenChange, onDeleted } = show(clinic);
    del.mockResolvedValue({
      data: { code: 200, message: "Success", data: null },
    });

    fireEvent.click(screen.getByRole("button", { name: "Delete clinic" }));

    await waitFor(() => {
      expect(del).toHaveBeenCalledWith(`/api/clinics/${clinic.id}`);
    });
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(onDeleted).toHaveBeenCalledWith(clinic);
  });

  it("does not delete when the confirmation is cancelled", () => {
    const { onOpenChange } = show(clinic);

    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

    expect(del).not.toHaveBeenCalled();
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("keeps the dialog open and shows a not-found message", async () => {
    const { onOpenChange } = show(clinic);
    del.mockRejectedValue(new ApiError("Clinic not found.", 404));

    fireEvent.click(screen.getByRole("button", { name: "Delete clinic" }));

    expect(
      await screen.findByRole("alert"),
    ).toHaveTextContent("This clinic was not found or has already been deleted.");
    expect(onOpenChange).not.toHaveBeenCalledWith(false);
  });

  it("shows a policy message when the backend rejects the delete", async () => {
    show(clinic);
    del.mockRejectedValue(new ApiError("Deletion policy violated.", 409));

    fireEvent.click(screen.getByRole("button", { name: "Delete clinic" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "This clinic cannot be deleted because the deletion policy was not met.",
    );
  });

  it("renders Vietnamese confirmation copy", () => {
    show(clinic, vi.fn(), vi.fn(), "vi");

    expect(
      screen.getByRole("heading", { name: "Xóa phòng khám" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Xóa phòng khám" }),
    ).toBeInTheDocument();
  });
});
