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
import type { UserRole } from "@/features/profile/types/profile-user.types";
import { ApiError } from "@/lib/errors";
import type { PortalKey } from "@/lib/portal";
import en from "@/messages/en.json";
import vi_ from "@/messages/vi.json";
import { useAuthStore } from "@/stores/use-auth-store";
import type {
  Notification,
  NotificationListParams,
} from "../types/notification.types";
import { NotificationBell } from "./NotificationBell";
import { NotificationCenter } from "./NotificationCenter";

vi.mock("next/navigation", async () => {
  const { useSyncExternalStore } = await import("react");
  const navigate = (url: string, replace = false) => {
    if (replace) window.history.replaceState(null, "", url);
    else window.history.pushState(null, "", url);
    window.dispatchEvent(new PopStateEvent("popstate"));
  };
  const router = {
    push: (url: string) => navigate(url),
    replace: (url: string) => navigate(url, true),
  };
  return {
    useRouter: () => router,
    usePathname: () => window.location.pathname,
    useSearchParams() {
      const query = useSyncExternalStore(
        (listener) => {
          window.addEventListener("popstate", listener);
          return () => window.removeEventListener("popstate", listener);
        },
        () => window.location.search,
      );
      return new URLSearchParams(query);
    },
  };
});
vi.mock("@/api/axios-client", () => ({
  default: { get: vi.fn(), patch: vi.fn() },
}));
vi.mock("@/components/ui/toast", () => ({ toast: { add: vi.fn() } }));

const get = vi.mocked(axiosClient.get);
const patch = vi.mocked(axiosClient.patch);

type Stored = Notification & { recipient: { id: string } };

const people = {
  me: { id: "me", full_name: "Minh", email: "minh@example.com" },
  lan: { id: "lan", full_name: "Lan", email: "lan@example.com" },
};

const stored = (
  id: string,
  person: keyof typeof people = "me",
  is_read = false,
): Stored => ({
  id,
  type: "SYSTEM_ANNOUNCEMENT",
  title: `Title ${id}`,
  message: `Message ${id}`,
  data: null,
  is_read,
  read_at: null,
  created_at: "2026-12-26T00:00:00.000Z",
  recipient: people[person],
});

const many = (count: number, isRead = false) =>
  Array.from({ length: count }, (_, i) => stored(`n${i + 1}`, "me", isRead));

// What the server holds. The mocked API applies the same rules as the real one.
let table: Stored[];
let signedIn: { id: string; roles: UserRole[] };

function signIn(roles: UserRole[], id = "me") {
  signedIn = { id, roles };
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

const paths: Record<PortalKey, string> = {
  admin: "/admin/notifications",
  clinic_admin: "/clinic-admin/notifications",
  customer: "/customer/notifications",
};

function mount(
  portal: PortalKey,
  { search = "", locale = "en", bell = false } = {},
) {
  window.history.replaceState(null, "", paths[portal] + search);
  return render(
    <NextIntlClientProvider
      locale={locale}
      messages={locale === "en" ? en : vi_}
      timeZone="Asia/Ho_Chi_Minh"
    >
      <QueryClientProvider client={queryClient}>
        {bell && <NotificationBell />}
        <NotificationCenter portal={portal} />
      </QueryClientProvider>
    </NextIntlClientProvider>,
  );
}

const titles = () =>
  screen.queryAllByRole("link", { name: /^Title/ }).map((a) => a.textContent);
const markButtons = () =>
  screen
    .queryAllByRole("button", { name: /^Mark as read: / })
    .map((button) => button.getAttribute("aria-label"));
const listRequests = () =>
  get.mock.calls
    .map(([, config]) => config?.params as NotificationListParams)
    // The other requests with limit 1 are the unread count.
    .filter(({ limit }) => limit !== 1);
const button = (name: string | RegExp) => screen.getByRole("button", { name });

function setMobile(matches: boolean) {
  vi.stubGlobal("matchMedia", () => ({
    matches,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
}

beforeEach(() => {
  clearAuthSession();
  setMobile(false);

  get.mockReset().mockImplementation(async (_url, config) => {
    const { page, limit, is_read, user_id } =
      config?.params as Required<NotificationListParams>;
    const isAdmin = signedIn.roles.includes("ADMIN");
    const rows = table.filter(
      (row) =>
        (isAdmin || row.recipient.id === signedIn.id) &&
        (user_id === undefined || row.recipient.id === user_id) &&
        (is_read === undefined || row.is_read === is_read),
    );
    return {
      data: {
        data: {
          items: rows
            .slice((page - 1) * limit, page * limit)
            .map(({ recipient, ...row }) =>
              isAdmin ? { ...row, recipient } : row,
            ),
          meta: {
            page,
            limit,
            total: rows.length,
            total_pages: Math.ceil(rows.length / limit),
          },
        },
      },
    };
  });
  patch.mockReset().mockImplementation(async (url) => {
    table = table.map((row) =>
      row.recipient.id === signedIn.id &&
      (url === "/api/notifications/read-all" ||
        url === `/api/notifications/${row.id}/read`)
        ? { ...row, is_read: true }
        : row,
    );
    return { data: {} };
  });
});

afterEach(() => {
  cleanup();
  queryClient.clear();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("who sees what", () => {
  beforeEach(() => {
    table = [stored("mine"), stored("read", "me", true), stored("hers", "lan")];
  });

  it.each([
    ["CUSTOMER", "customer"],
    ["CLINIC_ADMIN", "clinic_admin"],
  ] as const)(
    "shows a %s only their own notifications, without a recipient",
    async (role, portal) => {
      signIn([role]);
      mount(portal);

      expect(
        await screen.findByRole("link", { name: "Title mine" }),
      ).toHaveAttribute("href", `${paths[portal]}/mine`);
      expect(titles()).toEqual(["Title mine", "Title read"]);
      expect(screen.queryByText("Sent to")).toBeNull();
      expect(markButtons()).toEqual(["Mark as read: Title mine"]);
      expect(button("Mark all as read")).toBeEnabled();
      expect(screen.queryByRole("link", { name: "Send notification" })).toBeNull();
    },
  );

  it("shows an ADMIN everything with its recipient, and marks only their own", async () => {
    signIn(["ADMIN"]);
    mount("admin");

    const link = await screen.findByRole("link", { name: "Title hers" });
    expect(link).toHaveAttribute("href", "/admin/notifications/hers");
    expect(titles()).toEqual(["Title mine", "Title read", "Title hers"]);
    expect(
      screen.getByRole("columnheader", { name: "Sent to" }),
    ).toBeVisible();

    const hers = within(link.closest("tr")!);
    expect(hers.getByText("Lan")).toBeVisible();
    expect(hers.getByText("lan@example.com")).toBeVisible();
    // Unread for Lan, which an ADMIN can see but not change.
    expect(hers.getByText("Unread:")).toBeInTheDocument();
    expect(screen.getAllByText("Minh (you)")).toHaveLength(2);
    expect(markButtons()).toEqual(["Mark as read: Title mine"]);
    expect(
      screen.getByRole("link", { name: "Send notification" }),
    ).toHaveAttribute("href", "/admin/notifications/create");
  });

  it.each([
    ["CLINIC_ADMIN", "clinic_admin", "/clinic-admin/notifications/create"],
    ["CUSTOMER", "customer", undefined],
  ] as const)("offers a %s their own way to send, if any", (role, portal, href) => {
    signIn([role]);
    mount(portal);

    const link = screen.queryByRole("link", { name: "Notify customers" });
    expect(link?.getAttribute("href")).toBe(href);
  });

  it("puts the recipient inside the row on a phone", async () => {
    setMobile(true);
    signIn(["ADMIN"]);
    mount("admin");

    const link = await screen.findByRole("link", { name: "Title hers" });
    expect(screen.queryByRole("columnheader", { name: "Sent to" })).toBeNull();
    expect(link.closest("td")).toHaveTextContent("Sent to: Lan");
  });

  it("shows an ADMIN who is also a customer only their own there", async () => {
    signIn(["ADMIN", "CUSTOMER"]);
    mount("customer");

    await screen.findByRole("link", { name: "Title mine" });
    expect(titles()).toEqual(["Title mine", "Title read"]);
    expect(screen.queryByText("Sent to")).toBeNull();
  });

  it("drops the previous account's rows when another one signs in", async () => {
    signIn(["CUSTOMER"]);
    mount("customer");
    await screen.findByRole("link", { name: "Title mine" });

    get.mockImplementation(() => new Promise(() => {}));
    signIn(["CUSTOMER"], "lan");
    // Not even the table with the previous account's total.
    expect(screen.queryByRole("table")).toBeNull();
  });

  it("waits for the session before asking for notifications", () => {
    mount("customer");

    expect(get).not.toHaveBeenCalled();
    expect(screen.getByRole("heading", { name: "Notifications" })).toBeVisible();
  });
});

describe("filter and pages", () => {
  it("filters unread notifications and returns to the first page", async () => {
    table = [...many(12, true), stored("new")];
    signIn(["CUSTOMER"]);
    mount("customer", { search: "?page=2" });
    await screen.findByRole("link", { name: "Title new" });
    expect(button("All")).toHaveAttribute("aria-pressed", "true");

    fireEvent.click(button("Unread"));
    await waitFor(() => expect(titles()).toEqual(["Title new"]));
    expect(window.location.search).toBe("?is_read=false");
    expect(button("Unread")).toHaveAttribute("aria-pressed", "true");
    expect(listRequests().at(-1)).toEqual({
      page: 1,
      limit: 10,
      is_read: false,
      user_id: "me",
    });

    fireEvent.click(button("All"));
    await waitFor(() => expect(titles()).toHaveLength(10));
    expect(window.location.search).toBe("");
  });

  it("returns to the first page when the filter has more pages too", async () => {
    table = many(25);
    signIn(["CUSTOMER"]);
    mount("customer", { search: "?page=2" });
    await screen.findByRole("link", { name: "Title n11" });

    fireEvent.click(button("Unread"));
    await screen.findByRole("link", { name: "Title n1" });
    expect(window.location.search).toBe("?is_read=false");
  });

  it("returns to the first page when the page size changes", async () => {
    table = many(45);
    signIn(["CUSTOMER"]);
    mount("customer", { search: "?page=2" });
    await screen.findByRole("link", { name: "Title n11" });

    fireEvent.click(screen.getByRole("combobox"));
    const option = await screen.findByRole("option", { name: "20" });
    fireEvent.pointerDown(option);
    fireEvent.click(option);
    await waitFor(() => expect(window.location.search).toBe("?limit=20"));
    await screen.findByText("Title n1");
  });

  it("goes to the last page and stops there", async () => {
    table = many(12);
    signIn(["CUSTOMER"]);
    mount("customer");
    await screen.findByRole("link", { name: "Title n1" });

    fireEvent.click(button("Go to next page"));
    await waitFor(() => expect(titles()).toEqual(["Title n11", "Title n12"]));
    expect(window.location.search).toBe("?page=2");
    expect(screen.getByText(/11 – 12/)).toBeVisible();
    expect(button("Go to next page")).toBeDisabled();

    act(() => window.history.back());
    await waitFor(() => expect(titles()).toHaveLength(10));
  });

  it("reads page, size and filter from the address", async () => {
    table = many(25);
    signIn(["CUSTOMER"]);
    mount("customer", { search: "?is_read=false&page=2&limit=20" });

    await waitFor(() => expect(titles()).toHaveLength(5));
  });

  it.each(["?page=0&limit=7", "?page=abc&is_read=maybe", "?page=-1"])(
    "ignores the invalid address %s",
    async (search) => {
      table = many(1);
      signIn(["CUSTOMER"]);
      mount("customer", { search });

      await screen.findByRole("link", { name: "Title n1" });
      expect(listRequests()[0]).toEqual({ page: 1, limit: 10, user_id: "me" });
    },
  );

  it("moves to the last page when the address is beyond it", async () => {
    table = many(12);
    signIn(["CUSTOMER"]);
    const pushState = vi.spyOn(window.history, "pushState");
    mount("customer", { search: "?page=9" });

    await waitFor(() => expect(titles()).toEqual(["Title n11", "Title n12"]));
    expect(window.location.search).toBe("?page=2");
    // Otherwise the back button would return to the page that does not exist.
    expect(pushState).not.toHaveBeenCalled();
  });

  it("opens a page that was empty before and has notifications again", async () => {
    table = many(11);
    signIn(["CUSTOMER"]);
    mount("customer", { search: "?is_read=false&page=2" });
    fireEvent.click(
      await screen.findByRole("button", { name: "Mark as read: Title n11" }),
    );
    await waitFor(() => expect(titles()).toHaveLength(10));
    expect(window.location.search).toBe("?is_read=false");

    table = [...table, stored("new1"), stored("new2")];
    await act(() =>
      queryClient.invalidateQueries({ queryKey: ["notifications"] }),
    );
    await waitFor(() => expect(button("Go to next page")).toBeEnabled());

    fireEvent.click(button("Go to next page"));
    // The answer remembered for page 2 still says that it does not exist.
    expect(screen.getByRole("status")).toHaveTextContent("Loading");
    await waitFor(() => expect(titles()).toEqual(["Title new1", "Title new2"]));
    expect(window.location.search).toBe("?is_read=false&page=2");
  });
});

describe("marking as read", () => {
  it("updates the row, the badge and keeps the focus in the row", async () => {
    table = many(2);
    signIn(["CUSTOMER"]);
    mount("customer", { bell: true });
    const mark = await screen.findByRole("button", {
      name: "Mark as read: Title n1",
    });
    await screen.findByRole("button", { name: "Notifications, 2 unread" });
    mark.focus();
    fireEvent.click(mark);

    await screen.findByRole("button", { name: "Notifications, 1 unread" });
    await waitFor(() =>
      expect(markButtons()).toEqual(["Mark as read: Title n2"]),
    );
    expect(titles()).toEqual(["Title n1", "Title n2"]);
    expect(screen.getByText("Title n1").closest("article")).toHaveFocus();
  });

  it("goes back a page when the last unread one there is marked", async () => {
    table = many(11);
    signIn(["CUSTOMER"]);
    mount("customer", { search: "?is_read=false&page=2" });
    const mark = await screen.findByRole("button", {
      name: "Mark as read: Title n11",
    });

    // The previous page answers late, so the state in between is visible.
    const answer = get.getMockImplementation()!;
    let release = () => {};
    get.mockImplementation(async (url, config) => {
      const { page, limit } = config?.params as NotificationListParams;
      if (page === 1 && limit !== 1) {
        await new Promise<void>((resolve) => (release = resolve));
      }
      return answer(url, config);
    });
    mark.focus();
    fireEvent.click(mark);

    await waitFor(() =>
      expect(window.location.search).toBe("?is_read=false"),
    );
    expect(screen.queryByText("You have no unread notifications.")).toBeNull();
    expect(screen.getByRole("status")).toHaveTextContent("Loading");

    await act(async () => release());
    await waitFor(() => expect(titles()).toHaveLength(10));
    // The marked row is gone, so focus moved to the list instead of the page.
    expect(document.activeElement).not.toBe(document.body);
  });

  it("leaves the focus in the open page size menu when the list refreshes", async () => {
    table = many(2);
    signIn(["CUSTOMER"]);
    mount("customer");
    await screen.findByRole("link", { name: "Title n1" });

    fireEvent.click(screen.getByRole("combobox"));
    const option = await screen.findByRole("option", { name: "20" });
    act(() => option.focus());
    expect(option).toHaveFocus();

    table = [...table, stored("new")];
    await act(() =>
      queryClient.invalidateQueries({ queryKey: ["notifications"] }),
    );
    // The open menu hides the page behind it from assistive technology.
    await screen.findByText("Title new");
    expect(option).toHaveFocus();
  });

  it("marks all of the viewer's notifications, on every page", async () => {
    table = many(12);
    signIn(["CUSTOMER"]);
    mount("customer", { search: "?is_read=false&page=2" });
    await screen.findByRole("link", { name: "Title n12" });

    await waitFor(() => expect(button("Mark all as read")).toBeEnabled());
    fireEvent.click(button("Mark all as read"));

    expect(
      await screen.findByText("You have no unread notifications."),
    ).toBeVisible();
    expect(window.location.search).toBe("?is_read=false");
    expect(patch.mock.calls.map(([url]) => url)).toEqual([
      "/api/notifications/read-all",
    ]);
    expect(button("Mark all as read")).toHaveAttribute("aria-disabled", "true");
  });

  it("tells an ADMIN that marking all covers only their own", async () => {
    table = [stored("mine"), stored("hers", "lan")];
    signIn(["ADMIN"]);
    mount("admin", { search: "?is_read=false" });
    await screen.findByRole("link", { name: "Title mine" });
    expect(
      screen.getByText(/You can only mark the ones sent to you as read/),
    ).toBeVisible();

    const markMine = button("Mark all of mine as read");
    await waitFor(() => expect(markMine).toBeEnabled());
    fireEvent.click(markMine);

    await waitFor(() => expect(titles()).toEqual(["Title hers"]));
    expect(markMine).toHaveAttribute("aria-disabled", "true");
  });

  it("disables marking all when only other people have unread ones", async () => {
    table = [stored("mine", "me", true), stored("hers", "lan")];
    signIn(["ADMIN"]);
    mount("admin");
    await screen.findByRole("link", { name: "Title hers" });

    fireEvent.click(button("Mark all of mine as read"));
    expect(patch).not.toHaveBeenCalled();
  });
});

describe("states", () => {
  it.each([
    ["CUSTOMER", "customer", "en", "", "You have no notifications yet."],
    ["CUSTOMER", "customer", "vi", "?is_read=false", "Bạn không có thông báo chưa đọc."],
    ["ADMIN", "admin", "en", "", "There are no notifications yet."],
    ["ADMIN", "admin", "vi", "?is_read=false", "Không có thông báo nào chưa đọc."],
  ] as const)(
    "is empty for a %s (%s, %s, %s)",
    async (role, portal, locale, search, text) => {
      table = [];
      signIn([role]);
      mount(portal, { locale, search });

      expect(await screen.findByText(text)).toBeVisible();
      expect(screen.queryByRole("table")).toBeNull();
    },
  );

  it("shows loading, then an error that can be retried", async () => {
    table = many(1);
    signIn(["CUSTOMER"]);
    const answer = get.getMockImplementation()!;
    get.mockRejectedValue(new ApiError("Server text", 403));
    mount("customer");
    expect(screen.getByRole("status")).toHaveTextContent(
      "Loading notifications…",
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Couldn’t load your notifications.",
    );
    // The page shows the failure itself, so the client must not add a toast.
    expect(get.mock.calls[0][1]).toMatchObject({ skipErrorToast: true });

    get.mockImplementation(answer);
    fireEvent.click(button("Try again"));
    expect(await screen.findByRole("link", { name: "Title n1" })).toBeVisible();
  });

  it("keeps the list when a background refresh fails", async () => {
    table = many(1);
    signIn(["CUSTOMER"]);
    mount("customer");
    await screen.findByRole("link", { name: "Title n1" });

    get.mockRejectedValue(new ApiError("Server text", 403));
    await act(async () => {
      await queryClient.invalidateQueries({ queryKey: ["notifications"] });
      // React Query tells the page about the failure in the next task.
      await new Promise((resolve) => setTimeout(resolve));
    });
    expect(titles()).toEqual(["Title n1"]);
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("is translated to Vietnamese", async () => {
    table = [stored("hers", "lan")];
    signIn(["ADMIN"]);
    mount("admin", { locale: "vi" });

    await screen.findByRole("link", { name: "Title hers" });
    expect(screen.getByRole("heading", { name: "Thông báo" })).toBeVisible();
    expect(button("Tất cả")).toBeVisible();
    expect(button("Chưa đọc")).toBeVisible();
    expect(button("Đánh dấu đã đọc thông báo của tôi")).toBeVisible();
    expect(
      screen.getByRole("columnheader", { name: "Người nhận" }),
    ).toBeVisible();
  });
});
