import { QueryClientProvider } from "@tanstack/react-query";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { clearAuthSession } from "@/api/auth-session";
import axiosClient from "@/api/axios-client";
import queryClient from "@/api/query-client";
import { toast } from "@/components/ui/toast";
import type { UserRole } from "@/features/profile/types/profile-user.types";
import { ApiError } from "@/lib/errors";
import type { PortalKey } from "@/lib/portal";
import en from "@/messages/en.json";
import vi_ from "@/messages/vi.json";
import { useAuthStore } from "@/stores/use-auth-store";
import type { Notification } from "../types/notification.types";
import { NotificationBell } from "./NotificationBell";
import { NotificationDetails } from "./NotificationDetails";

vi.mock("next/navigation", () => ({
  usePathname: () => "/customer/pets",
  useParams: () => ({ id: "n-1" }),
}));
vi.mock("@/api/axios-client", () => ({
  default: { get: vi.fn(), patch: vi.fn() },
}));
vi.mock("@/components/ui/toast", () => ({ toast: { add: vi.fn() } }));

const get = vi.mocked(axiosClient.get);
const patch = vi.mocked(axiosClient.patch);

const confirmed: Notification = {
  id: "n-1",
  type: "APPOINTMENT_CONFIRMED",
  title: "Server title",
  message: "Server message",
  data: {
    appointment_id: "a-1",
    clinic_id: "c-1",
    clinic_name: "An Nhiên",
    pet_name: "Mít",
    service_name: "Exam",
    appointment_date: "2026-12-30",
  },
  is_read: false,
  read_at: null,
  created_at: "2026-12-26T00:00:00.000Z",
};

const announcement: Notification = {
  ...confirmed,
  type: "SYSTEM_ANNOUNCEMENT",
  title: "Maintenance",
  message: "Tonight at 10 PM.",
  data: null,
};

// What the server holds; null when the notification is missing, or belongs to
// someone else.
let stored: Notification | null;

function signIn(roles: UserRole[]) {
  act(() =>
    useAuthStore.getState().setSession(
      {
        id: "user-1",
        email: "user-1@example.com",
        full_name: "User",
        phone: "",
        avatar_url: null,
        roles,
        created_at: "",
        updated_at: "",
      },
      roles,
    ),
  );
}

function mount(
  portal: PortalKey = "customer",
  locale: "en" | "vi" = "en",
  withBell = false,
) {
  return render(
    <NextIntlClientProvider
      locale={locale}
      messages={locale === "en" ? en : vi_}
      timeZone="Asia/Ho_Chi_Minh"
    >
      <QueryClientProvider client={queryClient}>
        {withBell && <NotificationBell />}
        <NotificationDetails portal={portal} />
      </QueryClientProvider>
    </NextIntlClientProvider>,
  );
}

const detailRequests = () =>
  get.mock.calls.filter(([url]) => url === "/api/notifications/n-1").length;

beforeEach(() => {
  clearAuthSession();
  vi.mocked(toast.add).mockClear();
  stored = confirmed;

  get.mockReset().mockImplementation(async (url) => {
    if (url === "/api/notifications") {
      const items = stored && !stored.is_read ? [stored] : [];
      return {
        data: { data: { items, meta: { total: items.length } } },
      };
    }
    if (!stored) throw new ApiError("Not found", 404);
    return { data: { data: stored } };
  });
  patch.mockReset().mockImplementation(async () => {
    if (!stored) throw new ApiError("Not found", 404);
    stored = { ...stored, is_read: true };
    return { data: {} };
  });
});

afterEach(() => {
  cleanup();
  queryClient.clear();
});

describe("NotificationDetails", () => {
  it.each([
    ["en", "Appointment confirmed", /has been confirmed\.$/, "View appointment"],
    ["vi", "Lịch hẹn đã được xác nhận", /đã được xác nhận\.$/, "Xem lịch hẹn"],
  ] as const)(
    "shows the translated content in %s",
    async (locale, title, message, link) => {
      signIn(["CUSTOMER"]);
      mount("customer", locale);

      expect(await screen.findByRole("heading", { name: title })).toBeVisible();
      expect(screen.getByText(message)).toBeVisible();
      expect(screen.getByText("Exam")).toBeVisible();
      expect(screen.getByRole("link", { name: link })).toBeVisible();
      expect(screen.queryByText("Server title")).toBeNull();
    },
  );

  it.each([
    [["CUSTOMER"], "customer", "/customer/appointments/a-1"],
    [["CLINIC_ADMIN"], "clinic_admin", "/clinic-admin/appointments/a-1"],
    [["ADMIN"], "admin", "/admin/appointments/a-1"],
    [["CLINIC_ADMIN", "CUSTOMER"], "customer", "/customer/appointments/a-1"],
    // The customer appointment screens refuse an ADMIN.
    [["ADMIN", "CUSTOMER"], "customer", "/admin/appointments/a-1"],
  ] as [UserRole[], PortalKey, string][])(
    "links %s in the %s portal to %s",
    async (roles, portal, href) => {
      signIn(roles);
      mount(portal);

      expect(
        await screen.findByRole("link", { name: "View appointment" }),
      ).toHaveAttribute("href", href);
    },
  );

  it.each([
    // Opened from the portal the notification does not belong to.
    ["APPOINTMENT_CREATED", "customer", "/clinic-admin/appointments/a-1"],
    ["APPOINTMENT_CONFIRMED", "clinic_admin", "/customer/appointments/a-1"],
    ["APPOINTMENT_REJECTED", "clinic_admin", "/customer/appointments/a-1"],
    ["APPOINTMENT_COMPLETED", "clinic_admin", "/customer/appointments/a-1"],
    // Sent to either side, so the current portal is kept.
    ["APPOINTMENT_CANCELLED", "customer", "/customer/appointments/a-1"],
    ["APPOINTMENT_CANCELLED", "clinic_admin", "/clinic-admin/appointments/a-1"],
  ] as const)(
    "links a clinic owner who is also a customer from %s in the %s portal to %s",
    async (type, portal, href) => {
      stored = { ...confirmed, type };
      signIn(["CLINIC_ADMIN", "CUSTOMER"]);
      mount(portal);

      expect(
        await screen.findByRole("link", { name: "View appointment" }),
      ).toHaveAttribute("href", href);
    },
  );

  it("keeps the current portal when the account lost the addressed role", async () => {
    stored = { ...confirmed, type: "APPOINTMENT_CREATED" };
    signIn(["CUSTOMER"]);
    mount();

    expect(
      await screen.findByRole("link", { name: "View appointment" }),
    ).toHaveAttribute("href", "/customer/appointments/a-1");
  });

  it("asks for the current appointment instead of a cached one", async () => {
    signIn(["CUSTOMER"]);
    const key = ["appointments", "user-1", "a-1"];
    queryClient.setQueryData(key, { status: "PENDING" });
    mount();

    const link = await screen.findByRole("link", { name: "View appointment" });
    link.addEventListener("click", (event) => event.preventDefault());
    fireEvent.click(link);

    expect(queryClient.getQueryState(key)?.isInvalidated).toBe(true);
  });

  it("shows an announcement as stored, without a link", async () => {
    stored = announcement;
    signIn(["CUSTOMER"]);
    mount();

    expect(
      await screen.findByRole("heading", { name: "Maintenance" }),
    ).toBeVisible();
    expect(screen.getByText("Tonight at 10 PM.")).toBeVisible();
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("marks the notification as read once and updates the badge", async () => {
    signIn(["CUSTOMER"]);
    mount("customer", "en", true);

    await screen.findByRole("heading", { name: "Appointment confirmed" });
    await screen.findByRole("button", { name: "Notifications" });
    await waitFor(() => expect(detailRequests()).toBe(2));

    expect(patch.mock.calls.map(([url]) => url)).toEqual([
      "/api/notifications/n-1/read",
    ]);
    expect(toast.add).not.toHaveBeenCalled();
  });

  it("does not mark a notification that is already read", async () => {
    stored = { ...confirmed, is_read: true };
    signIn(["CUSTOMER"]);
    mount();

    await screen.findByRole("heading", { name: "Appointment confirmed" });
    expect(patch).not.toHaveBeenCalled();
  });

  it("does not mark someone else's notification for an ADMIN", async () => {
    stored = {
      ...confirmed,
      recipient: { id: "user-2", full_name: "Lan", email: "lan@example.com" },
    };
    signIn(["ADMIN"]);
    mount("admin");

    expect(await screen.findByText("Lan (lan@example.com)")).toBeVisible();
    expect(patch).not.toHaveBeenCalled();
  });

  it("marks an ADMIN's own notification", async () => {
    stored = {
      ...announcement,
      recipient: { id: "user-1", full_name: "User", email: "u@example.com" },
    };
    signIn(["ADMIN"]);
    mount("admin");

    await waitFor(() => expect(patch).toHaveBeenCalledOnce());
    expect(screen.queryByText("Sent to")).toBeNull();
  });

  it("keeps the content and stays quiet when marking fails", async () => {
    patch.mockRejectedValue(new ApiError("Server text", 500));
    signIn(["CUSTOMER"]);
    mount();

    await waitFor(() => expect(detailRequests()).toBe(2));
    expect(
      screen.getByRole("heading", { name: "Appointment confirmed" }),
    ).toBeVisible();
    expect(patch).toHaveBeenCalledOnce();
    expect(toast.add).not.toHaveBeenCalled();
  });

  it.each([
    ["en", 404, "Notification not found"],
    ["vi", 404, "Không tìm thấy thông báo"],
    ["en", 400, "Notification not found"],
  ] as const)("shows not found (%s, %s)", async (locale, status, title) => {
    get.mockRejectedValue(new ApiError("Server text", status));
    signIn(["CUSTOMER"]);
    mount("customer", locale);

    expect(await screen.findByRole("heading", { name: title })).toBeVisible();
    expect(detailRequests()).toBe(1);
    expect(patch).not.toHaveBeenCalled();
  });

  it("shows not found when it is deleted while being opened", async () => {
    patch.mockImplementation(async () => {
      stored = null;
      throw new ApiError("Not found", 404);
    });
    signIn(["CUSTOMER"]);
    mount();

    expect(
      await screen.findByRole("heading", { name: "Notification not found" }),
    ).toBeVisible();
  });

  it("offers a retry after another error", async () => {
    const answer = get.getMockImplementation()!;
    get.mockRejectedValue(new ApiError("Forbidden", 403));
    signIn(["CUSTOMER"]);
    mount();

    const retry = await screen.findByRole("button", { name: "Try again" });
    get.mockImplementation(answer);
    fireEvent.click(retry);

    expect(
      await screen.findByRole("heading", { name: "Appointment confirmed" }),
    ).toBeVisible();
  });
});

it("opens the details from the bell and closes the menu", async () => {
  signIn(["CUSTOMER"]);
  stored = { ...announcement, is_read: false };
  mount("customer", "en", true);
  patch.mockImplementation(() => new Promise(() => {}));
  fireEvent.click(await screen.findByRole("button", { name: /1 unread/ }));

  const menu = within(await screen.findByRole("dialog"));
  const link = await menu.findByRole("link", { name: "Maintenance" });
  expect(link).toHaveAttribute("href", "/customer/notifications/n-1");

  link.addEventListener("click", (event) => event.preventDefault());
  fireEvent.click(link);
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
});
