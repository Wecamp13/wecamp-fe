import {
  notifyManager,
  onlineManager,
  QueryClientProvider,
} from "@tanstack/react-query";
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
import { Activity } from "react";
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
import type {
  Notification,
  NotificationListParams,
} from "../types/notification.types";
import { NotificationBell } from "./NotificationBell";
import { NotificationCenter } from "./NotificationCenter";
import { NotificationDetails } from "./NotificationDetails";

const route = vi.hoisted(() => ({ id: "" }));
vi.mock("next/navigation", async () => {
  const { useSyncExternalStore } = await import("react");
  const navigate = (url: string) => {
    window.history.replaceState(null, "", url);
    window.dispatchEvent(new PopStateEvent("popstate"));
  };
  const router = { push: navigate, replace: navigate };
  return {
    useRouter: () => router,
    useParams: () => ({ id: route.id }),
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
  default: { get: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}));
vi.mock("@/components/ui/toast", () => ({ toast: { add: vi.fn() } }));

const get = vi.mocked(axiosClient.get);
const remove = vi.mocked(axiosClient.delete);
const addToast = vi.mocked(toast.add);

const people = {
  me: { id: "me", full_name: "Minh", email: "minh@example.com" },
  lan: { id: "lan", full_name: "Lan", email: "lan@example.com" },
};

const uuid = (n: number) =>
  `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

const stored = (
  n: number,
  person: keyof typeof people = "lan",
): Notification => ({
  id: uuid(n),
  type: "SYSTEM_ANNOUNCEMENT",
  title: `Title ${n}`,
  message: `Message ${n}`,
  data: null,
  is_read: false,
  read_at: null,
  created_at: "2026-12-26T00:00:00.000Z",
  recipient: people[person],
});
const many = (count: number) =>
  Array.from({ length: count }, (_, i) => stored(i + 1));

// What the server holds.
let table: Notification[];

function signIn(roles: UserRole[], id = "me") {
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

interface TreeOptions {
  portal?: PortalKey;
  locale?: string;
  page?: "list" | "details" | "none";
}

// Next.js hides the pages that were visited before instead of removing them.
const tree = ({
  portal = "admin",
  locale = "en",
  page = "list",
}: TreeOptions = {}) => (
  <NextIntlClientProvider
    locale={locale}
    messages={locale === "en" ? en : vi_}
    timeZone="Asia/Ho_Chi_Minh"
  >
    <QueryClientProvider client={queryClient}>
      <NotificationBell />
      <Activity mode={page === "list" ? "visible" : "hidden"}>
        <NotificationCenter portal={portal} />
      </Activity>
      {route.id && (
        <Activity mode={page === "details" ? "visible" : "hidden"}>
          <NotificationDetails portal={portal} />
        </Activity>
      )}
    </QueryClientProvider>
  </NextIntlClientProvider>
);

function mount(options?: TreeOptions, search = "") {
  window.history.replaceState(null, "", `/admin/notifications${search}`);
  return render(tree(options));
}

const button = (name: string | RegExp) => screen.getByRole("button", { name });
const titles = () =>
  screen
    .queryAllByRole("link", { name: /^Title/, hidden: true })
    .map((link) => link.textContent);
const deleteButtons = () =>
  screen
    .queryAllByRole("button", { name: /^Delete “/ })
    .map((element) => element.getAttribute("aria-label"));
const requests = () => remove.mock.calls.map(([url]) => url);
const toasts = () =>
  addToast.mock.calls.map(([options]) => [options.type, options.description]);
const settle = () =>
  act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 30));
  });

async function ask(title: string) {
  fireEvent.click(
    await screen.findByRole("button", {
      name: new RegExp(`^Delete “${title}”`),
    }),
  );
  return screen.findByRole("alertdialog");
}

const confirm = () => fireEvent.click(button("Delete"));

async function askAndConfirm(title: string) {
  await ask(title);
  confirm();
  await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
}

// Holds the answer back until it is called.
function holdDelete() {
  const answer = remove.getMockImplementation()!;
  let release!: () => Promise<void>;
  remove.mockImplementationOnce(async (url) => {
    await new Promise<void>((resolve) => {
      release = () => act(async () => resolve());
    });
    return answer(url);
  });
  return async () => {
    // The request leaves shortly after the click.
    await waitFor(() => expect(remove).toHaveBeenCalled());
    await release();
  };
}

beforeEach(() => {
  clearAuthSession();
  route.id = "";
  vi.stubGlobal("matchMedia", () => ({
    matches: false,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
  addToast.mockReset();

  get.mockReset().mockImplementation(async (url, config) => {
    if (url !== "/api/notifications") {
      const found = table.find(({ id }) => url === `/api/notifications/${id}`);
      if (!found) throw new ApiError("Server text", 404);
      return { data: { data: found } };
    }
    const { page, limit, is_read, user_id } =
      config?.params as Required<NotificationListParams>;
    const rows = table.filter(
      (row) =>
        (user_id === undefined || row.recipient?.id === user_id) &&
        (is_read === undefined || row.is_read === is_read),
    );
    return {
      data: {
        data: {
          items: rows.slice((page - 1) * limit, page * limit),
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
  // Applies the same rules as the real one, the dangerous one included.
  remove.mockReset().mockImplementation(async (url) => {
    const before = table.length;
    table = table.filter(({ id }) => url !== `/api/notifications/${id}`);
    if (table.length === before) throw new ApiError("Server text", 404);
    return { data: {} };
  });
});

afterEach(() => {
  cleanup();
  queryClient.clear();
  onlineManager.setOnline(true);
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("who can delete", () => {
  it("offers an ADMIN every row, and names its recipient", async () => {
    table = [stored(1, "me"), stored(2), { ...stored(3), recipient: undefined }];
    signIn(["ADMIN"]);
    mount();

    await screen.findByRole("link", { name: "Title 1" });
    expect(deleteButtons()).toEqual([
      "Delete “Title 1” sent to Minh",
      "Delete “Title 2” sent to Lan",
      "Delete “Title 3” sent to an unknown recipient",
    ]);
  });

  it.each([
    ["CUSTOMER", ["CUSTOMER"], "customer"],
    ["CLINIC_ADMIN", ["CLINIC_ADMIN"], "clinic_admin"],
    ["ADMIN who is also a CUSTOMER", ["ADMIN", "CUSTOMER"], "customer"],
    ["ADMIN who is also a CLINIC_ADMIN", ["ADMIN", "CLINIC_ADMIN"], "clinic_admin"],
  ] as [string, UserRole[], PortalKey][])(
    "never offers it to a %s in their own portal",
    async (_name, roles, portal) => {
      for (const matches of [false, true]) {
        vi.stubGlobal("matchMedia", () => ({
          matches,
          addEventListener: () => {},
          removeEventListener: () => {},
        }));
        table = [stored(1, "me")];
        signIn(roles);
        mount({ portal });

        await screen.findByRole("link", { name: "Title 1" });
        expect(screen.queryByRole("button", { name: /Delete/ })).toBeNull();
        expect(screen.queryByText("Delete")).toBeNull();
        cleanup();
      }
    },
  );

  it("offers it inside the row on a phone", async () => {
    vi.stubGlobal("matchMedia", () => ({
      matches: true,
      addEventListener: () => {},
      removeEventListener: () => {},
    }));
    table = [stored(1)];
    signIn(["ADMIN"]);
    mount();

    const link = await screen.findByRole("link", { name: "Title 1" });
    expect(deleteButtons()).toHaveLength(1);
    const remover = within(link.closest("td")!).getByRole("button", {
      name: /^Delete “/,
    });
    // Outside the clickable area that opens the details.
    expect(remover.closest("article, a")).toBeNull();
  });
});

describe("asking first", () => {
  beforeEach(() => {
    table = [stored(1, "me"), stored(2), { ...stored(3), recipient: undefined }];
    signIn(["ADMIN"]);
  });

  it("says what is deleted, whose it is, and that it is final", async () => {
    mount();
    const dialog = await ask("Title 2");

    expect(dialog).toHaveAccessibleName("Delete this notification?");
    expect(dialog).toHaveTextContent(
      /“Title 2”, sent to Lan \(lan@example\.com\) on Dec 2\d, 2026, \d+:\d\d [AP]M, will be permanently deleted\. This can’t be undone\./,
    );
    expect(remove).not.toHaveBeenCalled();
    expect(window.location.pathname).toBe("/admin/notifications");
  });

  it("tells apart two with the same title and recipient by their time", async () => {
    table = [
      stored(1),
      { ...stored(2), title: "Title 1", created_at: "2026-11-05T04:30:00.000Z" },
    ];
    mount();
    const buttons = await screen.findAllByRole("button", {
      name: /^Delete “Title 1”/,
    });
    fireEvent.click(buttons[1]);
    const dialog = await screen.findByRole("alertdialog");
    expect(dialog).toHaveTextContent(/on Nov \d, 2026/);
  });

  it("leaves the rows as they are", async () => {
    mount();
    const link = await screen.findByRole("link", { name: "Title 2" });
    await ask("Title 2");
    expect(link).toBeInTheDocument();
  });

  it("still makes sense without a recipient", async () => {
    mount();
    expect(await ask("Title 3")).toHaveTextContent(
      /“Title 3”, sent to an unknown recipient on .+, will be permanently deleted\./,
    );
  });

  it.each([
    ["Cancel", () => fireEvent.click(button("Cancel"))],
    [
      "Escape",
      () => fireEvent.keyDown(document.activeElement!, { key: "Escape" }),
    ],
  ])("deletes nothing after %s, and returns to the button", async (_, leave) => {
    mount();
    // Safari does not focus a button when it is clicked.
    await ask("Title 2");
    leave();

    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    await waitFor(() => expect(button(/^Delete “Title 2”/)).toHaveFocus());
    expect(remove).not.toHaveBeenCalled();
    expect(toasts()).toEqual([]);
    expect(titles()).toEqual(["Title 1", "Title 2", "Title 3"]);
  });
});

describe("deleting", () => {
  it("removes one row, refreshes the badge and moves the focus to the list", async () => {
    table = [stored(1, "me"), stored(2, "me"), stored(3)];
    signIn(["ADMIN"]);
    mount();
    await screen.findByRole("button", { name: "Notifications, 2 unread" });
    await askAndConfirm("Title 1");

    expect(requests()).toEqual([`/api/notifications/${uuid(1)}`]);
    expect(remove.mock.calls[0][1]).toMatchObject({ skipErrorToast: true });
    expect(toasts()).toEqual([["success", "The notification was deleted."]]);
    await screen.findByRole("button", { name: "Notifications, 1 unread" });
    expect(titles()).toEqual(["Title 2", "Title 3"]);
    await waitFor(() =>
      expect(document.activeElement).toContainElement(screen.getByRole("table")),
    );
    expect(document.activeElement).not.toBe(document.body);
  });

  it("removes the row even when the list cannot be refreshed", async () => {
    table = many(3);
    signIn(["ADMIN"]);
    mount();
    await ask("Title 2");
    get.mockRejectedValue(new ApiError("Server text", 403));
    confirm();

    await waitFor(() => expect(titles()).toEqual(["Title 1", "Title 3"]));
    await settle();
    expect(titles()).toEqual(["Title 1", "Title 3"]);
    expect(screen.getByRole("status")).toHaveTextContent("2 notifications");
  });

  it("leaves an emptied last page even when the list cannot be refreshed", async () => {
    table = many(11);
    signIn(["ADMIN"]);
    mount({}, "?page=2");
    await ask("Title 11");
    get.mockRejectedValue(new ApiError("Server text", 403));
    confirm();

    await waitFor(() => expect(window.location.search).toBe(""));
  });

  it("does not focus the button of a deleted row that is still drawn", async () => {
    table = many(3);
    signIn(["ADMIN"]);
    mount();
    await ask("Title 1");
    const focused: (string | null | undefined)[] = [];
    const record = () =>
      focused.push(document.activeElement?.getAttribute("aria-label"));
    // The list is told about the change well after the dialog has closed.
    notifyManager.setScheduler((callback) => setTimeout(callback, 60));
    document.addEventListener("focusin", record);
    try {
      confirm();
      await waitFor(() => expect(titles()).toEqual(["Title 2", "Title 3"]));
    } finally {
      document.removeEventListener("focusin", record);
      notifyManager.setScheduler((callback) => setTimeout(callback, 0));
    }
    expect(focused).not.toContain("Delete “Title 1” sent to Lan");
    expect(document.activeElement).toContainElement(screen.getByRole("table"));
  });

  it("goes back a page when the last row there is deleted", async () => {
    table = many(11);
    signIn(["ADMIN"]);
    mount({}, "?is_read=false&page=2");
    await askAndConfirm("Title 11");

    await waitFor(() => expect(window.location.search).toBe("?is_read=false"));
    await waitFor(() => expect(titles()).toHaveLength(10));
    expect(screen.queryByText("There are no unread notifications.")).toBeNull();
  });

  it("waits for the next rows instead of calling the list empty", async () => {
    table = many(3);
    signIn(["ADMIN"]);
    mount({}, "?limit=1");
    await ask("Title 1");
    const answer = get.getMockImplementation()!;
    let release = () => {};
    get.mockImplementation(async (url, config) => {
      await new Promise<void>((resolve) => {
        const previous = release;
        release = () => {
          previous();
          resolve();
        };
      });
      return answer(url, config);
    });
    confirm();

    await waitFor(() => expect(titles()).toEqual([]));
    await settle();
    expect(screen.queryByText("There are no notifications yet.")).toBeNull();
    expect(screen.getByRole("status")).toHaveTextContent("Loading");

    await act(async () => release());
    await waitFor(() => expect(titles()).toEqual(["Title 2"]));
  });

  it("offers to try again when the next rows cannot be loaded", async () => {
    table = many(3);
    signIn(["ADMIN"]);
    mount({}, "?limit=1");
    await ask("Title 1");
    const answer = get.getMockImplementation()!;
    get.mockRejectedValue(new ApiError("Server text", 403));
    confirm();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Couldn’t load the notifications.",
    );
    get.mockImplementation(answer);
    fireEvent.click(button("Try again"));
    await waitFor(() => expect(titles()).toEqual(["Title 2"]));
  });

  it("sends one request for a double click", async () => {
    table = many(2);
    signIn(["ADMIN"]);
    mount();
    await ask("Title 1");
    const release = holdDelete();
    const submit = button("Delete");
    // Both clicks before React draws the button again.
    act(() => {
      submit.click();
      submit.click();
    });
    expect(button("Deleting…")).toHaveAttribute("aria-disabled", "true");
    expect(button("Cancel")).toBeDisabled();
    fireEvent.click(button("Deleting…"));
    fireEvent.keyDown(document.activeElement!, { key: "Escape" });
    expect(screen.getByRole("alertdialog")).toBeVisible();

    await release();
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(remove).toHaveBeenCalledOnce();
    expect(table).toHaveLength(1);
  });

  it.each(["success", "a failure", "cancel"])(
    "ignores a click while the dialog fades out after %s",
    async (reason) => {
      // The animation never ends, so the closed dialog stays in the page.
      const original = Object.getOwnPropertyDescriptor(
        HTMLElement.prototype,
        "getAnimations",
      );
      Object.defineProperty(HTMLElement.prototype, "getAnimations", {
        configurable: true,
        value: () => [{ finished: new Promise(() => {}), pending: false }],
      });
      try {
        table = many(2);
        signIn(["ADMIN"]);
        mount();
        const dialog = await ask("Title 1");
        if (reason === "a failure") {
          remove.mockRejectedValueOnce(new ApiError("Server text", 500));
        }
        fireEvent.click(button(reason === "cancel" ? "Cancel" : "Delete"));
        await waitFor(() => expect(dialog).toHaveAttribute("data-closed"));
        const sent = remove.mock.calls.length;

        const submit = within(dialog).getByRole("button", {
          name: "Delete",
          hidden: true,
        });
        expect(submit).toBeEnabled();
        fireEvent.click(submit);
        await settle();
        expect(remove).toHaveBeenCalledTimes(sent);
        expect(sent).toBe(reason === "cancel" ? 0 : 1);
      } finally {
        if (original) {
          Object.defineProperty(
            HTMLElement.prototype,
            "getAnimations",
            original,
          );
        } else {
          Reflect.deleteProperty(HTMLElement.prototype, "getAnimations");
        }
      }
    },
  );
});

describe("when it does not work", () => {
  it("says so when it had already been deleted, and refreshes", async () => {
    table = many(3);
    signIn(["ADMIN"]);
    mount();
    await screen.findByRole("link", { name: "Title 2" });
    table = table.filter(({ title }) => title !== "Title 2");
    await askAndConfirm("Title 2");

    expect(toasts()).toEqual([["info", "This notification had already been deleted."]]);
    await waitFor(() => expect(titles()).toEqual(["Title 1", "Title 3"]));
  });

  it.each([
    [new ApiError("Server text", 403), "The notification wasn’t deleted: your account isn’t allowed to delete notifications."],
    [new ApiError("Server text", 400), "The notification wasn’t deleted. Please try again."],
    [new ApiError("Server text", 500), "We couldn’t confirm whether the notification was deleted. Check the list before trying again."],
    [new ApiError("No response from server", 503), "We couldn’t confirm whether the notification was deleted. Check the list before trying again."],
  ])("explains %o and checks the list again", async (error, text) => {
    table = many(3);
    signIn(["ADMIN"]);
    mount();
    await screen.findByRole("link", { name: "Title 2" });
    remove.mockRejectedValueOnce(error);
    const before = get.mock.calls.length;
    await askAndConfirm("Title 2");

    expect(toasts()).toEqual([["error", text]]);
    await waitFor(() => expect(get.mock.calls.length).toBeGreaterThan(before));
    expect(titles()).toEqual(["Title 1", "Title 2", "Title 3"]);
    await waitFor(() => expect(button(/^Delete “Title 2”/)).toHaveFocus());

    // It can be confirmed again.
    await askAndConfirm("Title 2");
    expect(titles()).toEqual(["Title 1", "Title 3"]);
  });

  it("fails at once without a connection, and sends nothing later", async () => {
    table = many(3);
    signIn(["ADMIN"]);
    mount();
    await ask("Title 2");
    remove.mockRejectedValueOnce(new ApiError("No response from server", 503));
    act(() => onlineManager.setOnline(false));
    confirm();

    await waitFor(() =>
      expect(toasts()).toEqual([
        ["error", expect.stringContaining("couldn’t confirm")],
      ]),
    );
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    const sent = remove.mock.calls.length;

    act(() => onlineManager.setOnline(true));
    await settle();
    expect(remove).toHaveBeenCalledTimes(sent);
    expect(table).toHaveLength(3);
  });

  it("drops the row when a request without an answer did arrive", async () => {
    table = many(3);
    signIn(["ADMIN"]);
    mount();
    const answer = remove.getMockImplementation()!;
    remove.mockImplementationOnce(async (url) => {
      await answer(url);
      throw new ApiError("No response from server", 503);
    });
    await askAndConfirm("Title 2");

    await waitFor(() => expect(titles()).toEqual(["Title 1", "Title 3"]));
    expect(toasts()).toEqual([
      ["error", expect.stringContaining("couldn’t confirm")],
    ]);
    await waitFor(() =>
      expect(document.activeElement).toContainElement(screen.getByRole("table")),
    );
  });

  it("is translated to Vietnamese", async () => {
    table = many(2);
    signIn(["ADMIN"]);
    mount({ locale: "vi" });
    fireEvent.click(
      await screen.findByRole("button", { name: "Xóa “Title 1” gửi cho Lan" }),
    );
    const dialog = await screen.findByRole("alertdialog");
    expect(dialog).toHaveTextContent(
      /“Title 1” gửi cho Lan \(lan@example\.com\) lúc \d\d:\d\d 2\d thg 12, 2026 sẽ bị xóa vĩnh viễn và không khôi phục được\./,
    );
    remove.mockRejectedValueOnce(new ApiError("Server text", 500));
    fireEvent.click(button("Xóa"));

    await waitFor(() =>
      expect(toasts()).toEqual([
        [
          "error",
          "Không xác nhận được thông báo đã bị xóa hay chưa. Hãy xem lại danh sách trước khi thử lại.",
        ],
      ]),
    );
  });
});

describe("leaving meanwhile", () => {
  beforeEach(() => {
    table = many(3);
    signIn(["ADMIN"]);
  });

  it("tells the result elsewhere, and shows no old dialog on the way back", async () => {
    const { rerender } = mount();
    await ask("Title 1");
    const release = holdDelete();
    confirm();

    rerender(tree({ page: "none" }));
    expect(screen.queryByRole("alertdialog")).toBeNull();
    await release();
    expect(toasts()).toEqual([["success", "The notification was deleted."]]);

    rerender(tree());
    await waitFor(() => expect(titles()).toEqual(["Title 2", "Title 3"]));
    expect(screen.queryByRole("alertdialog")).toBeNull();
  });

  it("closes a dialog that was never answered", async () => {
    const { rerender } = mount();
    await ask("Title 1");
    rerender(tree({ page: "none" }));
    rerender(tree());
    await settle();

    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(remove).not.toHaveBeenCalled();
  });

  it("keeps the dialog of another row open when the first answer arrives", async () => {
    const { rerender } = mount();
    await ask("Title 1");
    const release = holdDelete();
    confirm();
    rerender(tree({ page: "none" }));
    rerender(tree());

    const dialog = await ask("Title 2");
    await release();
    expect(toasts()).toHaveLength(1);
    expect(dialog).toBeVisible();
    expect(dialog).toHaveTextContent("Title 2");
    confirm();
    await waitFor(() => expect(toasts()).toHaveLength(2));
    expect(requests()).toEqual([
      `/api/notifications/${uuid(1)}`,
      `/api/notifications/${uuid(2)}`,
    ]);
  });

  it("leaves nothing behind for the next account", async () => {
    mount();
    await ask("Title 1");
    const release = holdDelete();
    confirm();

    act(() => clearAuthSession());
    signIn(["ADMIN"], "lan");
    expect(screen.queryByRole("alertdialog")).toBeNull();
    await release();
    await settle();
    expect(toasts()).toEqual([]);
  });

  it("does not open a deleted notification from the cache", async () => {
    route.id = uuid(1);
    const { rerender } = mount({ page: "details" });
    await screen.findByRole("heading", { name: "Title 1" });

    rerender(tree());
    await askAndConfirm("Title 1");

    // The server is slow, so whatever is remembered would stay visible.
    get.mockImplementation(() => new Promise(() => {}));
    rerender(tree({ page: "details" }));
    await settle();
    expect(screen.queryByRole("heading", { name: "Title 1" })).toBeNull();
  });
});
