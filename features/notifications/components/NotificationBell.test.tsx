import { QueryClientProvider, focusManager } from "@tanstack/react-query";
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
import type { UserRole } from "@/features/profile/types/profile-user.types";
import { ApiError } from "@/lib/errors";
import en from "@/messages/en.json";
import vi_ from "@/messages/vi.json";
import { useAuthStore } from "@/stores/use-auth-store";
import type { Notification } from "../types/notification.types";
import { NotificationBell } from "./NotificationBell";

const navigation = vi.hoisted(() => ({ pathname: "/" }));
vi.mock("next/navigation", () => ({
  usePathname: () => navigation.pathname,
}));
vi.mock("@/api/axios-client", () => ({ default: { get: vi.fn() } }));

const get = vi.mocked(axiosClient.get);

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
  created_at: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
};

type Params = { is_read?: boolean; user_id?: string; limit?: number };
type Inbox = { items: Notification[]; unread: number };

function serve(inboxes: Record<string, Inbox>) {
  get.mockImplementation(async (_url, config) => {
    const { is_read, user_id } = config?.params as Params;
    const inbox = inboxes[user_id ?? ""];
    const total = is_read === false ? inbox.unread : inbox.items.length;
    return {
      data: {
        code: 200,
        message: "Success",
        data: {
          items: inbox.items,
          meta: { page: 1, limit: 5, total, total_pages: 1 },
        },
      },
    };
  });
}

function signIn(id: string, roles: UserRole[] = ["CUSTOMER"]) {
  act(() =>
    useAuthStore.getState().setSession(
      {
        id,
        email: `${id}@example.com`,
        full_name: id,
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

function mount(locale: "en" | "vi" = "en") {
  return render(
    <NextIntlClientProvider
      locale={locale}
      messages={locale === "en" ? en : vi_}
      timeZone="Asia/Ho_Chi_Minh"
    >
      <QueryClientProvider client={queryClient}>
        <NotificationBell />
      </QueryClientProvider>
    </NextIntlClientProvider>,
  );
}

const openMenu = async (name: RegExp = /notifications/i) => {
  fireEvent.click(await screen.findByRole("button", { name }));
  return screen.findByRole("dialog");
};

beforeEach(() => {
  navigation.pathname = "/";
  get.mockReset();
  clearAuthSession();
});

afterEach(() => {
  cleanup();
  queryClient.clear();
  vi.useRealTimers();
});

describe("NotificationBell", () => {
  it("shows nothing and requests nothing for a visitor", () => {
    const { container } = mount();

    expect(container).toBeEmptyDOMElement();
    expect(get).not.toHaveBeenCalled();
  });

  it.each([
    ["ADMIN", "/admin/notifications"],
    ["CLINIC_ADMIN", "/clinic-admin/notifications"],
    ["CUSTOMER", "/customer/notifications"],
  ] as const)(
    "limits %s to their own notifications and links to %s",
    async (role, href) => {
      serve({ "user-1": { items: [confirmed], unread: 3 } });
      signIn("user-1", [role]);
      mount();

      const dialog = await openMenu(/3 unread/);
      await within(dialog).findByText("Appointment confirmed");

      expect(
        within(dialog).getByRole("link", { name: "View all notifications" }),
      ).toHaveAttribute("href", href);
      expect(get.mock.calls.length).toBeGreaterThanOrEqual(2);
      for (const [url, config] of get.mock.calls) {
        expect(url).toBe("/api/notifications");
        expect(config?.params).toMatchObject({ user_id: "user-1" });
      }
    },
  );

  it.each([
    ["/customer/pets", "/customer/notifications"],
    ["/clinics", "/admin/notifications"],
    // Not one of this user's portals.
    ["/clinic-admin/dashboard", "/admin/notifications"],
  ])(
    "from %s, sends a user with several roles to %s",
    async (pathname, href) => {
      navigation.pathname = pathname;
      serve({ "user-1": { items: [], unread: 0 } });
      signIn("user-1", ["ADMIN", "CUSTOMER"]);
      mount();

      const dialog = await openMenu();
      expect(within(dialog).getByRole("link")).toHaveAttribute("href", href);
    },
  );

  it("counts unread from the total and loads five only when opened", async () => {
    serve({ "user-1": { items: [confirmed], unread: 120 } });
    signIn("user-1");
    mount();

    expect(await screen.findByText("99+")).toBeInTheDocument();
    expect(get).toHaveBeenCalledTimes(1);
    expect(get.mock.calls[0][1]?.params).toMatchObject({ is_read: false });

    await openMenu(/120 unread/);
    await waitFor(() =>
      expect(get).toHaveBeenCalledWith(
        "/api/notifications",
        expect.objectContaining({
          params: { page: 1, limit: 5, user_id: "user-1" },
        }),
      ),
    );
  });

  it("has no badge when everything is read", async () => {
    serve({ "user-1": { items: [], unread: 0 } });
    signIn("user-1");
    mount();

    const dialog = await openMenu(/^Notifications$/);
    expect(
      await within(dialog).findByText("You have no notifications yet."),
    ).toBeInTheDocument();
    expect(screen.queryByText("0")).not.toBeInTheDocument();
  });

  it.each([
    [
      "en",
      "Appointment confirmed",
      "The appointment for Mít at An Nhiên on 30/12/2026 has been confirmed.",
      "2 hours ago",
    ],
    [
      "vi",
      "Lịch hẹn đã được xác nhận",
      "Lịch hẹn của Mít tại An Nhiên vào ngày 30/12/2026 đã được xác nhận.",
      "2 giờ trước",
    ],
  ] as const)(
    "translates automatic notifications in %s",
    async (locale, title, message, time) => {
      serve({ "user-1": { items: [confirmed], unread: 1 } });
      signIn("user-1");
      mount(locale);

      const dialog = await openMenu(/notifications|thông báo/i);
      expect(await within(dialog).findByText(title)).toBeInTheDocument();
      expect(within(dialog).getByText(message)).toBeInTheDocument();
      expect(within(dialog).getByText(time)).toBeInTheDocument();
      expect(within(dialog).queryByText("Server title")).toBeNull();
    },
  );

  it("adds the reason, and shows announcements and unknown types as stored", async () => {
    serve({
      "user-1": {
        items: [
          {
            ...confirmed,
            type: "APPOINTMENT_REJECTED",
            data: { ...confirmed.data, reason: "Fully booked" },
          },
          {
            ...confirmed,
            id: "n-2",
            type: "CLINIC_ANNOUNCEMENT",
            title: "Holiday hours",
            message: "Closing at 5 PM.",
            data: { clinic_id: "c-1", clinic_name: "An Nhiên" },
          },
          {
            ...confirmed,
            id: "n-3",
            type: "VACCINATION_DUE" as Notification["type"],
            title: "Vaccination due",
          },
          { ...confirmed, id: "n-4", title: "No details", data: null },
        ],
        unread: 4,
      },
    });
    signIn("user-1");
    mount();

    const dialog = await openMenu();
    expect(
      await within(dialog).findByText(/declined\. Reason: Fully booked$/),
    ).toBeInTheDocument();
    for (const text of [
      "Holiday hours",
      "Closing at 5 PM.",
      "Vaccination due",
      "No details",
    ]) {
      expect(within(dialog).getByText(text)).toBeInTheDocument();
    }
  });

  it("never shows the previous user's notifications after switching account", async () => {
    let answerSecondUser = () => {};
    serve({
      "user-1": { items: [confirmed], unread: 7 },
      "user-2": { items: [], unread: 0 },
    });
    signIn("user-1");
    mount();
    await openMenu(/7 unread/);
    await screen.findByText("Appointment confirmed");

    const answer = get.getMockImplementation()!;
    get.mockImplementation(async (...args) => {
      await new Promise<void>((resolve) => (answerSecondUser = resolve));
      return answer(...args);
    });
    signIn("user-2");

    // Checked while the second user's request is still pending.
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(screen.queryByText("Appointment confirmed")).toBeNull();
    expect(
      screen.getByRole("button", { name: "Notifications" }),
    ).toBeInTheDocument();
    await act(async () => answerSecondUser());
  });

  it("drops cached notifications when the session is cleared", async () => {
    serve({ "user-1": { items: [confirmed], unread: 7 } });
    signIn("user-1");
    const { container } = mount();
    await screen.findByRole("button", { name: /7 unread/ });

    act(() => clearAuthSession());

    expect(container).toBeEmptyDOMElement();
    expect(
      queryClient.getQueriesData({ queryKey: ["notifications"] }),
    ).toEqual([]);
  });

  it("shows an error with a retry, and asks for no toast", async () => {
    get.mockRejectedValue(new ApiError("Not found", 404));
    signIn("user-1");
    mount();

    const dialog = await openMenu();
    expect(await within(dialog).findByRole("alert")).toHaveTextContent(
      "Couldn’t load your notifications.",
    );
    for (const [, config] of get.mock.calls) {
      expect(config).toMatchObject({ skipErrorToast: true });
    }

    serve({ "user-1": { items: [confirmed], unread: 1 } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Try again" }));
    expect(
      await within(dialog).findByText("Appointment confirmed"),
    ).toBeInTheDocument();
  });

  it("keeps the last badge when a refresh fails", async () => {
    serve({ "user-1": { items: [], unread: 2 } });
    signIn("user-1");
    mount();
    await screen.findByRole("button", { name: /2 unread/ });

    get.mockRejectedValue(new ApiError("Not found", 404));
    const before = get.mock.calls.length;
    await act(async () => {
      focusManager.setFocused(false);
      focusManager.setFocused(true);
    });
    focusManager.setFocused(undefined);

    await waitFor(() => expect(get.mock.calls.length).toBe(before + 1));
    expect(screen.getByRole("button", { name: /2 unread/ })).toBeVisible();
  });

  it("refreshes the badge every minute", async () => {
    vi.useFakeTimers();
    serve({ "user-1": { items: [], unread: 1 } });
    signIn("user-1");
    mount();
    await act(() => vi.advanceTimersByTimeAsync(10));
    expect(screen.getByRole("button", { name: /1 unread/ })).toBeVisible();

    serve({ "user-1": { items: [], unread: 2 } });
    await act(() => vi.advanceTimersByTimeAsync(60_000));

    expect(screen.getByRole("button", { name: /2 unread/ })).toBeVisible();
  });

  it("closes with Escape and returns focus to the bell", async () => {
    serve({ "user-1": { items: [confirmed], unread: 1 } });
    signIn("user-1");
    mount();
    const dialog = await openMenu();

    fireEvent.keyDown(dialog, { key: "Escape" });

    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await waitFor(() =>
      expect(screen.getByRole("button", { name: /1 unread/ })).toHaveFocus(),
    );
  });
});
