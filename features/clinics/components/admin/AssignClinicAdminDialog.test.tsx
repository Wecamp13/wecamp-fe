import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import axiosClient from "@/api/axios-client";
import { toast } from "@/components/ui/toast";
import type { User } from "@/features/users/types/user.types";
import { ApiError } from "@/lib/errors";
import en from "@/messages/en.json";
import viMessages from "@/messages/vi.json";

import type { Clinic } from "../../types/clinic.types";
import { AssignClinicAdminDialog } from "./AssignClinicAdminDialog";

vi.mock("@/api/axios-client", () => ({
  default: { get: vi.fn(), post: vi.fn() },
}));

vi.mock("@/components/ui/toast", () => ({
  toast: { add: vi.fn() },
}));

const get = vi.mocked(axiosClient.get);
const post = vi.mocked(axiosClient.post);
const addToast = vi.mocked(toast.add);

const clinic: Clinic = {
  id: "10000000-0000-4000-8000-000000000001",
  name: "Sunrise Pet Clinic",
  description: null,
  phone: null,
  email: null,
  address: null,
  city: null,
  latitude: null,
  longitude: null,
  logo_url: null,
  is_active: true,
  created_at: "2026-01-01T00:00:00.000Z",
  updated_at: "2026-01-02T00:00:00.000Z",
};

const user: User = {
  id: "20000000-0000-4000-8000-000000000010",
  created_at: "2026-01-01T00:00:00.000Z",
  updated_at: "2026-01-01T00:00:00.000Z",
  deleted_at: null,
  email: "customer@example.com",
  full_name: "Demo Customer",
  phone: "0900000003",
  avatar_url: null,
  is_active: true,
  roles: [
    {
      id: "30000000-0000-4000-8000-000000000001",
      created_at: "2026-01-01T00:00:00.000Z",
      updated_at: "2026-01-01T00:00:00.000Z",
      deleted_at: null,
      name: "CUSTOMER",
      description: "",
    },
  ],
};

const assignment = {
  user_id: user.id,
  clinic_id: clinic.id,
  joined_at: "2026-01-03T00:00:00.000Z",
  email: user.email,
  full_name: user.full_name,
  phone: user.phone,
  avatar_url: null,
};

function mockUsers(items: User[], total = items.length) {
  get.mockResolvedValue({
    data: {
      code: 200,
      message: "Success",
      data: { items, meta: { total, page: 1, limit: 10, total_pages: 1 } },
    },
  });
}

function show(locale: "en" | "vi" = "en") {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const invalidate = vi.spyOn(client, "invalidateQueries");
  const onOpenChange = vi.fn();
  const onAssigned = vi.fn();

  render(
    <NextIntlClientProvider
      locale={locale}
      messages={locale === "en" ? en : viMessages}
      timeZone="UTC"
    >
      <QueryClientProvider client={client}>
        <AssignClinicAdminDialog
          open
          clinic={clinic}
          onOpenChange={onOpenChange}
          onAssigned={onAssigned}
        />
      </QueryClientProvider>
    </NextIntlClientProvider>,
  );

  return { invalidate, onOpenChange, onAssigned };
}

async function chooseUser() {
  fireEvent.click(await screen.findByRole("radio", { name: "Demo Customer" }));
  fireEvent.click(screen.getByRole("button", { name: "Assign" }));

  return screen.findByRole("alertdialog", {
    name: "Assign this administrator?",
  });
}

async function chooseUserAndConfirm() {
  await chooseUser();
  fireEvent.click(screen.getByRole("button", { name: "Confirm" }));
}

beforeEach(() => mockUsers([user]));

afterEach(() => {
  cleanup();
  get.mockReset();
  post.mockReset();
  addToast.mockReset();
});

describe("AssignClinicAdminDialog", () => {
  it("assigns the chosen user, refreshes the lists and closes", async () => {
    post.mockResolvedValue({
      data: { code: 201, message: "Success", data: assignment },
    });
    const { invalidate, onOpenChange, onAssigned } = show();

    await chooseUserAndConfirm();

    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
    expect(post).toHaveBeenCalledWith(`/api/clinics/${clinic.id}/admins`, {
      user_id: user.id,
    });
    expect(onAssigned).toHaveBeenCalledOnce();
    expect(invalidate).toHaveBeenCalledWith({
      queryKey: ["clinics", "admins", clinic.id],
    });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["users"] });
    expect(addToast).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "success",
        description: "Demo Customer can now manage Sunrise Pet Clinic.",
      }),
    );
  });

  it("asks for confirmation before sending the request", async () => {
    const { onOpenChange } = show();

    expect(await chooseUser()).toHaveTextContent(
      "Demo Customer (customer@example.com) will be able to manage Sunrise Pet Clinic.",
    );
    expect(post).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Go back" }));

    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(post).not.toHaveBeenCalled();
    expect(onOpenChange).not.toHaveBeenCalled();
    expect(screen.getByRole("radio", { name: "Demo Customer" })).toBeChecked();
  });

  it("requires a user before sending the request", async () => {
    show();
    await screen.findByRole("radio", { name: "Demo Customer" });

    fireEvent.click(screen.getByRole("button", { name: "Assign" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Select a user to assign.",
    );
    expect(post).not.toHaveBeenCalled();
  });

  it.each([
    [400, "The clinic or user ID is invalid."],
    [401, "You are not signed in or your session is invalid."],
    [
      403,
      "Only accounts with the ADMIN role can assign clinic administrators.",
    ],
    [404, "This clinic or user no longer exists."],
    [409, "This user is already assigned to this clinic or another clinic."],
    [503, "Could not assign the administrator. Please try again."],
  ])("keeps the dialog open and explains a %i error", async (status, text) => {
    post.mockRejectedValue(new ApiError("Server message", status));
    const { onOpenChange, onAssigned } = show();

    await chooseUserAndConfirm();

    expect(await screen.findByText(text)).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(screen.getAllByText(text)).toHaveLength(1);
    expect(onOpenChange).not.toHaveBeenCalled();
    expect(onAssigned).not.toHaveBeenCalled();
    // The Axios interceptor owns the error toast.
    expect(addToast).not.toHaveBeenCalled();
  });

  it("searches by name and email and clears the earlier choice", async () => {
    show();
    fireEvent.click(await screen.findByRole("radio", { name: "Demo Customer" }));

    fireEvent.change(screen.getByLabelText("Full name"), {
      target: { value: " Demo " },
    });
    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "customer@" },
    });

    await waitFor(() =>
      expect(get).toHaveBeenLastCalledWith("/api/users", {
        params: {
          page: 1,
          limit: 10,
          sort_by: "full_name",
          sort_order: "ASC",
          full_name: "Demo",
          email: "customer@",
        },
      }),
    );
    expect(
      await screen.findByRole("radio", { name: "Demo Customer" }),
    ).not.toBeChecked();
  });

  it("shows the empty state and blocks submitting", async () => {
    mockUsers([]);
    show();

    expect(
      await screen.findByText("No users match your search."),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Assign" })).toBeDisabled();
  });

  it("says when more users match than are listed", async () => {
    mockUsers([user], 25);
    show();

    expect(
      await screen.findByText(
        "Showing 1 of 25 users. Search to narrow the list.",
      ),
    ).toBeInTheDocument();
  });

  it("retries after the users fail to load", async () => {
    get.mockRejectedValueOnce(new ApiError("Unavailable", 500));
    show();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Could not load users.",
    );
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));

    expect(
      await screen.findByRole("radio", { name: "Demo Customer" }),
    ).toBeInTheDocument();
  });

  it("renders Vietnamese labels", async () => {
    show("vi");

    expect(
      await screen.findByRole("heading", { name: "Phân công quản trị viên" }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Họ và tên")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Phân công" })).toBeVisible();
  });
});
