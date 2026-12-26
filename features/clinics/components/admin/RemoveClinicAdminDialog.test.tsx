import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, describe, expect, it, vi } from "vitest";

import axiosClient from "@/api/axios-client";
import { toast } from "@/components/ui/toast";
import { ApiError } from "@/lib/errors";
import en from "@/messages/en.json";
import viMessages from "@/messages/vi.json";

import { clinicQueryKeys } from "../../hooks/clinic-query-keys";
import type { Clinic, ClinicAdminListItem } from "../../types/clinic.types";
import { RemoveClinicAdminDialog } from "./RemoveClinicAdminDialog";

vi.mock("@/api/axios-client", () => ({
  default: { delete: vi.fn() },
}));

vi.mock("@/components/ui/toast", () => ({
  toast: { add: vi.fn() },
}));

const del = vi.mocked(axiosClient.delete);
const addToast = vi.mocked(toast.add);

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

const admin: ClinicAdminListItem = {
  user_id: "20000000-0000-4000-8000-000000000010",
  clinic_id: clinic.id,
  joined_at: "2026-01-03T00:00:00.000Z",
  email: "partner@example.com",
  full_name: "Clinic Administrator",
  phone: "0900000002",
  avatar_url: null,
};

function show(locale: "en" | "vi" = "en") {
  const onOpenChange = vi.fn();
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  const invalidate = vi.spyOn(client, "invalidateQueries");

  render(
    <NextIntlClientProvider
      locale={locale}
      messages={locale === "en" ? en : viMessages}
      timeZone="UTC"
    >
      <QueryClientProvider client={client}>
        <RemoveClinicAdminDialog
          open
          clinic={clinic}
          admin={admin}
          onOpenChange={onOpenChange}
        />
      </QueryClientProvider>
    </NextIntlClientProvider>,
  );

  return { onOpenChange, invalidate };
}

afterEach(() => {
  cleanup();
  del.mockReset();
  addToast.mockReset();
});

describe("RemoveClinicAdminDialog", () => {
  it("names the user and clinic and says the account and role are kept", () => {
    show();

    expect(
      screen.getByRole("heading", { name: "Remove this administrator?" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Clinic Administrator (partner@example.com) will no longer be able to manage Sunrise Pet Clinic. The user account and the Clinic Admin role are kept.",
      ),
    ).toBeInTheDocument();
    expect(del).not.toHaveBeenCalled();
  });

  it("does not remove when the confirmation is cancelled", () => {
    const { onOpenChange, invalidate } = show();

    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(del).not.toHaveBeenCalled();
    expect(invalidate).not.toHaveBeenCalled();
  });

  it("removes the assignment without a body, refreshes the list and closes", async () => {
    const { onOpenChange, invalidate } = show();
    del.mockResolvedValue({
      data: { code: 200, message: "Success", data: null },
    });

    fireEvent.click(screen.getByRole("button", { name: "Remove" }));

    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
    expect(del).toHaveBeenCalledExactlyOnceWith(
      `/api/clinics/${clinic.id}/admins/${admin.user_id}`,
    );
    expect(invalidate).toHaveBeenCalledExactlyOnceWith({
      queryKey: clinicQueryKeys.adminLists(clinic.id),
    });
    expect(addToast).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        type: "success",
        description: "Clinic Administrator can no longer manage Sunrise Pet Clinic.",
      }),
    );
  });

  it("disables both buttons while the request is pending", async () => {
    const { onOpenChange } = show();
    del.mockReturnValue(new Promise(() => {}));

    fireEvent.click(screen.getByRole("button", { name: "Remove" }));

    expect(
      await screen.findByRole("button", { name: "Removing..." }),
    ).toBeDisabled();
    expect(screen.getByRole("button", { name: "Cancel" })).toBeDisabled();
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("refreshes the list and only offers Close when the assignment is missing", async () => {
    const { onOpenChange, invalidate } = show();
    del.mockRejectedValue(new ApiError("Assignment not found.", 404));

    fireEvent.click(screen.getByRole("button", { name: "Remove" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "This assignment no longer exists. It may have already been removed.",
    );
    expect(invalidate).toHaveBeenCalledExactlyOnceWith({
      queryKey: clinicQueryKeys.adminLists(clinic.id),
    });
    expect(screen.queryByRole("button", { name: "Remove" })).toBeNull();
    // The Axios interceptor owns the error toast.
    expect(addToast).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it.each([
    [400, "The clinic or user ID is invalid."],
    [401, "You are not signed in or your session is invalid."],
    [403, "Only accounts with the ADMIN role can remove clinic administrators."],
    [500, "Could not remove the administrator. Please try again."],
  ])("keeps the dialog open for a retry after a %i error", async (status, text) => {
    const { onOpenChange, invalidate } = show();
    del.mockRejectedValue(new ApiError("Failed", status));

    fireEvent.click(screen.getByRole("button", { name: "Remove" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(text);
    expect(screen.getByRole("button", { name: "Remove" })).toBeEnabled();
    expect(invalidate).not.toHaveBeenCalled();
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("renders Vietnamese confirmation copy", () => {
    show("vi");

    expect(
      screen.getByRole("heading", { name: "Gỡ quản trị viên này?" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Gỡ" })).toBeInTheDocument();
  });
});
