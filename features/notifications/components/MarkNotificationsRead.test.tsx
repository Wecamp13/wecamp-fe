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
import { ApiError } from "@/lib/errors";
import en from "@/messages/en.json";
import vi_ from "@/messages/vi.json";
import { useAuthStore } from "@/stores/use-auth-store";
import type { Notification } from "../types/notification.types";
import { NotificationBell } from "./NotificationBell";
import { NotificationItem } from "./NotificationItem";

vi.mock("next/navigation", () => ({ usePathname: () => "/" }));
vi.mock("@/api/axios-client", () => ({
  default: { get: vi.fn(), patch: vi.fn() },
}));
vi.mock("@/components/ui/toast", () => ({ toast: { add: vi.fn() } }));

const get = vi.mocked(axiosClient.get);
const patch = vi.mocked(axiosClient.patch);

const announcement = (id: string, is_read = false): Notification => ({
  id,
  type: "SYSTEM_ANNOUNCEMENT",
  title: `Title ${id}`,
  message: `Message ${id}`,
  data: null,
  is_read,
  read_at: is_read ? "2026-12-27T00:00:00.000Z" : null,
  created_at: "2026-12-26T00:00:00.000Z",
});

// What the server holds; the mocked API reads and changes it.
let inbox: Notification[];

const markRead = (matches: (item: Notification) => boolean) => {
  inbox = inbox.map((item) =>
    matches(item) ? { ...item, is_read: true } : item,
  );
};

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

const openMenu = async (name: RegExp) => {
  fireEvent.click(await screen.findByRole("button", { name }));
  return within(await screen.findByRole("dialog"));
};

beforeEach(() => {
  clearAuthSession();
  vi.mocked(toast.add).mockClear();
  inbox = [announcement("n-1"), announcement("n-2"), announcement("n-3", true)];

  get.mockReset().mockImplementation(async (_url, config) => {
    const { is_read } = config?.params as { is_read?: boolean };
    const items =
      is_read === false ? inbox.filter((item) => !item.is_read) : inbox;
    return {
      data: {
        data: {
          items,
          meta: { page: 1, limit: 5, total: items.length, total_pages: 1 },
        },
      },
    };
  });
  patch.mockReset().mockImplementation(async (url) => {
    markRead(
      (item) =>
        url === "/api/notifications/read-all" ||
        url === `/api/notifications/${item.id}/read`,
    );
    return { data: {} };
  });

  useAuthStore.getState().setSession(
    {
      id: "user-1",
      email: "user-1@example.com",
      full_name: "User",
      phone: "",
      avatar_url: null,
      roles: ["CUSTOMER"],
      created_at: "",
      updated_at: "",
    },
    ["CUSTOMER"],
  );
});

afterEach(() => {
  cleanup();
  queryClient.clear();
});

describe("marking notifications as read", () => {
  it("offers the action on unread notifications only", async () => {
    mount();
    const menu = await openMenu(/2 unread/);

    await menu.findByText("Title n-3");
    expect(
      menu.getAllByRole("button", { name: /^Mark as read: / }),
    ).toHaveLength(2);
    expect(
      menu.queryByRole("button", { name: "Mark as read: Title n-3" }),
    ).toBeNull();
  });

  it("marks one, then updates the item and the badge", async () => {
    mount();
    const menu = await openMenu(/2 unread/);
    const button = await menu.findByRole("button", {
      name: "Mark as read: Title n-1",
    });
    button.focus();
    fireEvent.click(button);

    await screen.findByRole("button", { name: /1 unread/ });
    await waitFor(() => expect(button).not.toBeInTheDocument());

    expect(patch.mock.calls.map(([url]) => url)).toEqual([
      "/api/notifications/n-1/read",
    ]);
    expect(
      menu.getByRole("button", { name: "Mark as read: Title n-2" }),
    ).toBeEnabled();
    // Focus stays in the menu although the button is gone.
    expect(menu.getByText("Title n-1").closest("article")).toHaveFocus();
    expect(toast.add).not.toHaveBeenCalled();
  });

  it("marks all, then disables the action", async () => {
    mount();
    const menu = await openMenu(/2 unread/);
    await menu.findByText("Title n-1");
    fireEvent.click(menu.getByRole("button", { name: "Mark all as read" }));

    await screen.findByRole("button", { name: "Notifications" });
    await waitFor(() =>
      expect(menu.queryByRole("button", { name: /^Mark as read: / })).toBeNull(),
    );

    const markAll = menu.getByRole("button", { name: "Mark all as read" });
    expect(markAll).toHaveAttribute("aria-disabled", "true");
    fireEvent.click(markAll);
    expect(patch.mock.calls.map(([url]) => url)).toEqual([
      "/api/notifications/read-all",
    ]);
  });

  it("does not put focus on an action when the menu opens", async () => {
    mount();
    await openMenu(/2 unread/);

    await waitFor(() => expect(screen.getByRole("dialog")).toHaveFocus());
  });

  it("cannot mark all when nothing is unread", async () => {
    markRead(() => true);
    mount();
    const menu = await openMenu(/^Notifications$/);
    await menu.findByText("Title n-1");

    fireEvent.click(menu.getByRole("button", { name: "Mark all as read" }));
    expect(patch).not.toHaveBeenCalled();
  });

  it.each([
    ["en", "Mark as read: Title n-1", en.notifications.mark_read_error],
    ["en", "Mark all as read", en.notifications.mark_read_error],
    ["vi", "Đánh dấu đã đọc: Title n-1", vi_.notifications.mark_read_error],
    ["vi", "Đánh dấu đã đọc tất cả", vi_.notifications.mark_read_error],
  ] as const)(
    "keeps the state and shows one translated message when it fails (%s, %s)",
    async (locale, name, description) => {
      patch.mockRejectedValue(new ApiError("Server text", 500));
      mount(locale);
      const menu = await openMenu(/2 unread|2 chưa đọc/);
      const button = await menu.findByRole("button", { name });
      fireEvent.click(button);

      await waitFor(() => expect(toast.add).toHaveBeenCalledOnce());
      expect(toast.add).toHaveBeenCalledWith(
        expect.objectContaining({ type: "error", description }),
      );
      // The shared client would otherwise add a second, untranslated toast.
      expect(patch.mock.calls[0][2]).toMatchObject({ skipErrorToast: true });
      await waitFor(() =>
        expect(button).not.toHaveAttribute("aria-disabled", "true"),
      );
      expect(button).toBeEnabled();
      expect(
        screen.getByRole("button", { name: /2 unread|2 chưa đọc/ }),
      ).toBeInTheDocument();
    },
  );

  it("drops a notification that was deleted in the meantime", async () => {
    mount();
    const menu = await openMenu(/2 unread/);
    const button = await menu.findByRole("button", {
      name: "Mark as read: Title n-1",
    });
    inbox = inbox.filter((item) => item.id !== "n-1");
    patch.mockRejectedValue(new ApiError("Not found", 404));
    fireEvent.click(button);

    await waitFor(() => expect(menu.queryByText("Title n-1")).toBeNull());
    expect(screen.getByRole("button", { name: /1 unread/ })).toBeVisible();
  });

  it("finishes the update when the menu is closed right after the click", async () => {
    let answer = () => {};
    const respond = patch.getMockImplementation()!;
    patch.mockImplementation(async (...args) => {
      await new Promise<void>((resolve) => (answer = resolve));
      return respond(...args);
    });
    mount();
    const menu = await openMenu(/2 unread/);
    fireEvent.click(
      await menu.findByRole("button", { name: "Mark as read: Title n-1" }),
    );
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());

    await act(async () => answer());
    expect(
      await screen.findByRole("button", { name: /1 unread/ }),
    ).toBeInTheDocument();
  });

  it("has no action when the viewer is not the recipient", () => {
    render(
      <NextIntlClientProvider locale="en" messages={en} timeZone="UTC">
        <QueryClientProvider client={queryClient}>
          <NotificationItem notification={announcement("n-1")} />
        </QueryClientProvider>
      </NextIntlClientProvider>,
    );

    expect(screen.queryByRole("button")).toBeNull();
  });
});
