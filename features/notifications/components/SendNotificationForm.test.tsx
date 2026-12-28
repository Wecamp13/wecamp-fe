import { onlineManager, QueryClientProvider } from "@tanstack/react-query";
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
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import axiosClient from "@/api/axios-client";
import queryClient from "@/api/query-client";
import { toast } from "@/components/ui/toast";
import type { QueryListUser } from "@/features/users/types/user.types";
import { ApiError } from "@/lib/errors";
import { useAuthStore } from "@/stores/use-auth-store";
import en from "@/messages/en.json";
import vi_ from "@/messages/vi.json";
import { notificationQueryKeys } from "../hooks/notification-query-keys";
import { SendNotificationForm } from "./SendNotificationForm";
import { SendNotificationPage } from "./SendNotificationPage";

const push = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("@/api/axios-client", () => ({
  default: { get: vi.fn(), post: vi.fn() },
}));
vi.mock("@/components/ui/toast", () => ({ toast: { add: vi.fn() } }));

const get = vi.mocked(axiosClient.get);
const post = vi.mocked(axiosClient.post);
const addToast = vi.mocked(toast.add);

// Two pages of ten. Sorted by email, like the request asks for.
let people: {
  id: string;
  full_name: string;
  email: string;
  is_active: boolean;
}[];

beforeEach(() => {
  people = Array.from({ length: 12 }, (_, i) => {
    const n = String(i + 1).padStart(2, "0");
    return {
      id: `id-${n}`,
      full_name: `Person ${n}`,
      email: `p${n}@example.com`,
      is_active: n !== "03",
    };
  });
  get.mockReset().mockImplementation(async (url, config) => {
    if (url !== "/api/users") {
      const found = people.find(({ id }) => url === `/api/users/${id}`);
      if (!found) throw new ApiError("User not found", 404);
      return { data: { data: found } };
    }
    const { page, limit, full_name = "", email = "" } =
      config?.params as QueryListUser;
    const rows = people.filter(
      (person) =>
        person.full_name.toLowerCase().includes(full_name.toLowerCase()) &&
        person.email.includes(email),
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
  post.mockReset().mockImplementation(async (_url, body) => ({
    data: {
      data: {
        created_count:
          (body as { recipient_ids?: string[] }).recipient_ids?.length ?? 11,
      },
    },
  }));
  push.mockReset();
  addToast.mockReset();
});

afterEach(() => {
  cleanup();
  queryClient.clear();
  onlineManager.setOnline(true);
  vi.restoreAllMocks();
});

const tree = (locale = "en", mode: "visible" | "hidden" = "visible") => (
  <NextIntlClientProvider locale={locale} messages={locale === "en" ? en : vi_}>
    <QueryClientProvider client={queryClient}>
      <Activity mode={mode}>
        <SendNotificationForm />
      </Activity>
    </QueryClientProvider>
  </NextIntlClientProvider>
);
const mount = (locale?: string) => render(tree(locale));

const button = (name: string | RegExp) => screen.getByRole("button", { name });
const person = (n: string) =>
  screen.findByRole("checkbox", { name: new RegExp(`Person ${n}`) });
const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
const choose = (audience: RegExp) =>
  fireEvent.click(screen.getByRole("radio", { name: audience }));
const pick = async (n: string) => fireEvent.click(await person(n));

function write(title = "Maintenance", message = "Tonight at 22:00") {
  type("Title", title);
  type("Message", message);
}

// Replaced, not changed: the query cache still holds the old object.
const deactivate = (n: string) => {
  people = people.map((person) =>
    person.id === `id-${n}` ? { ...person, is_active: false } : person,
  );
};

async function submit() {
  fireEvent.click(button("Send"));
  return screen.findByRole("alertdialog");
}

async function sendAndFail(error: unknown) {
  post.mockRejectedValueOnce(error);
  await submit();
  fireEvent.click(button("Send now"));
  await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
}

it("sends to the selected people and reports how many were notified", async () => {
  const invalidate = vi.spyOn(queryClient, "invalidateQueries");
  mount();
  write("  Maintenance ", " Tonight at 22:00\n");
  await pick("01");
  await pick("02");

  const dialog = await submit();
  expect(within(dialog).getByText("Send to 2 people?")).toBeVisible();
  expect(dialog).toHaveTextContent("“Maintenance” will be sent to the 2 people you selected.");
  expect(post).not.toHaveBeenCalled();

  fireEvent.click(button("Send now"));
  await waitFor(() => expect(push).toHaveBeenCalledWith("/admin/notifications"));
  expect(post.mock.calls).toEqual([
    [
      "/api/notifications",
      {
        title: "Maintenance",
        message: "Tonight at 22:00",
        recipient_ids: ["id-01", "id-02"],
      },
      { skipErrorToast: true },
    ],
  ]);
  expect(addToast).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({
      type: "success",
      description: "Notification sent to 2 people.",
    }),
  );
  // Refreshes the lists and the bell.
  expect(invalidate).toHaveBeenCalledWith({
    queryKey: notificationQueryKeys.all,
  });
  // Next.js may show this page again, which must not offer the same text.
  expect(screen.getByLabelText("Title")).toHaveValue("");
  expect(screen.getByText("No one selected yet")).toBeVisible();
});

it("broadcasts without asking for recipients", async () => {
  mount();
  write();
  choose(/Everyone/);
  expect(screen.queryByRole("group", { name: "Recipients" })).toBeNull();

  const dialog = await submit();
  expect(within(dialog).getByText("Send to everyone?")).toBeVisible();
  fireEvent.click(button("Send now"));

  await waitFor(() => expect(push).toHaveBeenCalled());
  expect(post.mock.calls).toEqual([
    [
      "/api/notifications/broadcast",
      { title: "Maintenance", message: "Tonight at 22:00" },
      { skipErrorToast: true },
    ],
  ]);
  expect(addToast).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ description: "Notification sent to 11 people." }),
  );
});

it("refuses blank text and an empty selection, all at once", async () => {
  mount();
  write("   ", "\n ");
  fireEvent.click(button("Send"));

  expect(await screen.findByText("Enter a title.")).toBeVisible();
  expect(screen.getByText("Enter a message.")).toBeVisible();
  expect(screen.getByText("Select at least one valid recipient.")).toBeVisible();
  expect(screen.getByLabelText("Title")).toHaveFocus();
  expect(screen.queryByRole("alertdialog")).toBeNull();

  // The error goes away with the choice, not at the next attempt.
  await pick("01");
  await waitFor(() =>
    expect(
      screen.queryByText("Select at least one valid recipient."),
    ).toBeNull(),
  );
  expect(post).not.toHaveBeenCalled();
});

it("keeps the selection when the audience changes and changes back", async () => {
  mount();
  write();
  await pick("01");
  choose(/Everyone/);
  choose(/Selected people/);

  expect(await person("01")).toBeChecked();
  expect(
    within(await submit()).getByText("Send to 1 person?"),
  ).toBeVisible();
});

it("keeps the selection across pages and searches", async () => {
  mount();
  await pick("01");
  fireEvent.click(button("Next"));
  await pick("12");
  expect(screen.queryByRole("checkbox", { name: /Person 01/ })).toBeNull();

  type("Search by name", "person 05");
  await pick("05");
  // A new search starts from its first page.
  expect(get.mock.lastCall?.[1]?.params).toMatchObject({
    full_name: "person 05",
    page: 1,
  });
  expect(screen.getByText("3 people selected")).toBeVisible();

  fireEvent.click(button("Remove Person 12 (p12@example.com)"));
  expect(screen.getByText("2 people selected")).toHaveFocus();
  type("Search by name", "");
  expect(await person("01")).toBeChecked();
});

it("searches on Enter instead of submitting the form", async () => {
  mount();
  await person("01");
  type("Search by email", "p07");
  const notCancelled = fireEvent.keyDown(
    screen.getByLabelText("Search by email"),
    { key: "Enter" },
  );

  expect(notCancelled).toBe(false);
  await waitFor(() =>
    expect(screen.queryByRole("checkbox", { name: /Person 01/ })).toBeNull(),
  );
  expect(await person("07")).toBeVisible();
});

it("does not offer inactive people, but lets go of one already chosen", async () => {
  mount();
  const inactive = await person("03");
  expect(inactive).toHaveAttribute("aria-disabled", "true");
  fireEvent.click(inactive);
  expect(screen.getByText("No one selected yet")).toBeVisible();

  write();
  await pick("04");
  deactivate("04");
  await sendAndFail(new ApiError("Người nhận không hợp lệ", 422));

  // The list is loaded again and shows who was deactivated.
  await waitFor(async () =>
    expect((await person("04")).closest("li")).toHaveTextContent("Inactive"),
  );
  await pick("04");
  expect(screen.getByText("No one selected yet")).toBeVisible();
});

it("names the refused recipients and keeps everything that was entered", async () => {
  mount();
  write();
  await pick("01");
  await pick("02");
  await pick("04");
  deactivate("02");
  people = people.filter(({ id }) => id !== "id-04");
  await sendAndFail(new ApiError("INVALID_RECIPIENT", 422));

  expect(
    await screen.findByText(
      /deactivated or deleted: Person 02 \(p02@example\.com\), Person 04 \(p04@example\.com\)\./,
    ),
  ).toBeVisible();
  expect(screen.getByLabelText("Title")).toHaveValue("Maintenance");
  expect(screen.getByLabelText("Message")).toHaveValue("Tonight at 22:00");
  expect(await person("01")).toBeChecked();
  expect(addToast).not.toHaveBeenCalled();
  expect(push).not.toHaveBeenCalled();
  await waitFor(() =>
    expect(screen.getByLabelText("Search by name")).toHaveFocus(),
  );

  // Trying again after the correction works.
  fireEvent.click(button("Remove Person 02 (p02@example.com)"));
  fireEvent.click(button("Remove Person 04 (p04@example.com)"));
  await submit();
  fireEvent.click(button("Send now"));
  await waitFor(() => expect(push).toHaveBeenCalledOnce());
});

it("still explains a refused recipient when nobody can be singled out", async () => {
  mount();
  write();
  await pick("01");
  await sendAndFail(new ApiError("INVALID_RECIPIENT", 422));

  expect(
    screen.getByText(/^Nothing was sent: someone you selected/),
  ).toBeVisible();
});

it("does not blame someone who could not be looked up", async () => {
  mount();
  write();
  await pick("01");
  await pick("02");
  deactivate("02");
  const answer = get.getMockImplementation()!;
  get.mockImplementation(async (url, config) => {
    if (url === "/api/users/id-01") throw new ApiError("No response", 503);
    return answer(url, config);
  });
  await sendAndFail(new ApiError("INVALID_RECIPIENT", 422));

  expect(
    await screen.findByText(/deleted: Person 02 \(p02@example\.com\)\./),
  ).toBeVisible();
});

it.each([
  "another selection",
  "another attempt",
])("does not wait for the names, nor adds them to %s", async (next) => {
  mount();
  write();
  await pick("01");
  await pick("02");
  deactivate("02");
  const answer = get.getMockImplementation()!;
  let lookUp!: () => void;
  const lookedUp = new Promise<void>((resolve) => (lookUp = resolve));
  get.mockImplementation(async (url, config) => {
    if (url !== "/api/users") await lookedUp;
    return answer(url, config);
  });
  // Waits until the dialog is closed.
  await sendAndFail(new ApiError("INVALID_RECIPIENT", 422));
  expect(
    screen.getByText(/^Nothing was sent: someone you selected/),
  ).toBeVisible();

  if (next === "another selection") {
    fireEvent.click(button("Remove Person 02 (p02@example.com)"));
  } else {
    await sendAndFail(new ApiError("No response from server", 503));
  }
  lookUp();
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 20));
  });
  expect(screen.queryByText(/deactivated or deleted/)).toBeNull();
});

it("tells people with the same name apart", async () => {
  people[1].full_name = "Person 01";
  mount();
  fireEvent.click(
    await screen.findByRole("checkbox", { name: /p02@example\.com/ }),
  );

  const chosen = button("Remove Person 01 (p02@example.com)").closest("li");
  expect(chosen).toHaveTextContent("p02@example.com");
});

it("cannot go past the last page of a search that is still loading", async () => {
  mount();
  await person("01");
  expect(button("Next")).toBeEnabled();
  const answer = get.getMockImplementation()!;
  let load!: () => void;
  const loaded = new Promise<void>((resolve) => (load = resolve));
  get.mockImplementation(async (url, config) => {
    await loaded;
    return answer(url, config);
  });
  type("Search by name", "Person 1");
  fireEvent.keyDown(screen.getByLabelText("Search by name"), { key: "Enter" });

  await waitFor(() =>
    expect(button("Next")).toHaveAttribute("aria-disabled", "true"),
  );
  fireEvent.click(button("Next"));
  load();
  expect(await person("12")).toBeVisible();
  for (const [, config] of get.mock.calls) {
    expect(config?.params).toMatchObject({ page: 1 });
  }
});

it("returns to the last page when the list has become shorter", async () => {
  mount();
  await person("01");
  fireEvent.click(button("Next"));
  await person("12");

  people = people.slice(0, 5);
  await act(() => queryClient.invalidateQueries({ queryKey: ["users"] }));
  expect(await person("05")).toBeVisible();
  expect(screen.queryByText(/^Page/)).toBeNull();
});

it.each([
  ["en", "Enter a title., Enter a message.", "Title"],
  ["vi", "Vui lòng nhập tiêu đề., Vui lòng nhập nội dung.", "Tiêu đề"],
])("puts a 400 next to its fields (%s)", async (locale, serverMessage, title) => {
  const t = (locale === "en" ? en : vi_).notifications.send;
  mount(locale);
  type(t.fields.title, "x");
  type(t.fields.message, "y");
  choose(new RegExp(t.audience.everyone));
  post.mockRejectedValueOnce(new ApiError(serverMessage, 400));
  fireEvent.click(button(t.submit));
  await screen.findByRole("alertdialog");
  fireEvent.click(button(t.confirm.submit));

  await waitFor(() =>
    expect(screen.getByLabelText(title)).toHaveAccessibleDescription(
      t.errors.title,
    ),
  );
  expect(screen.getByLabelText(t.fields.message)).toHaveAccessibleDescription(
    t.errors.message,
  );
  expect(screen.queryByText(t.errors.recipients)).toBeNull();
  expect(screen.queryByText(t.errors.failed)).toBeNull();
  expect(addToast).not.toHaveBeenCalled();
  await waitFor(() => expect(screen.getByLabelText(title)).toHaveFocus());
});

it.each([
  ["an unknown 400", new ApiError("Field x is not allowed.", 400), /wasn’t sent/],
  ["a 403", new ApiError("Forbidden", 403), /isn’t allowed/],
  ["no answer", new ApiError("No response from server", 503), /couldn’t confirm/],
])("shows one message for %s and never retries", async (_name, error, text) => {
  mount();
  write();
  choose(/Everyone/);
  await sendAndFail(error);

  expect(screen.getByRole("alert")).toHaveTextContent(text);
  expect(screen.getByLabelText("Title")).toHaveValue("Maintenance");
  expect(post).toHaveBeenCalledOnce();
  expect(addToast).not.toHaveBeenCalled();
});

it("fails at once without a connection, and sends nothing later", async () => {
  mount();
  write();
  await pick("01");
  act(() => onlineManager.setOnline(false));
  await sendAndFail(new ApiError("No response from server", 503));

  expect(screen.getByRole("alert")).toHaveTextContent(/couldn’t confirm/);
  expect(screen.getByLabelText("Title")).toHaveValue("Maintenance");
  expect(screen.getByLabelText("Message")).toHaveValue("Tonight at 22:00");
  expect(await person("01")).toBeChecked();

  // Long enough for a request that was waiting for the connection to leave.
  await act(async () => {
    onlineManager.setOnline(true);
    await new Promise((resolve) => setTimeout(resolve, 30));
  });
  expect(post).toHaveBeenCalledOnce();
  expect(push).not.toHaveBeenCalled();
});

it("sends once however often the button is pressed", async () => {
  let answer!: (value: unknown) => void;
  post.mockReturnValueOnce(new Promise((resolve) => (answer = resolve)));
  mount();
  write();
  choose(/Everyone/);
  await submit();

  const confirm = button("Send now");
  // Dispatched together, before React can disable the button.
  confirm.click();
  confirm.click();
  await waitFor(() => expect(button("Sending…")).toBeDisabled());
  fireEvent.click(button("Sending…"));
  // It cannot be closed either, which would allow another attempt.
  fireEvent.keyDown(screen.getByRole("alertdialog"), { key: "Escape" });
  expect(screen.getByRole("alertdialog")).toBeVisible();

  answer({ data: { data: { created_count: 11 } } });
  await waitFor(() => expect(push).toHaveBeenCalledOnce());
  expect(post).toHaveBeenCalledOnce();
  expect(addToast).toHaveBeenCalledOnce();
});

it.each([
  ["a success", undefined],
  ["a failure", new ApiError("down", 500)],
])("ignores a click while the dialog fades out after %s", async (_name, error) => {
  // The animation never ends, so the closed dialog stays in the page.
  const animations = Object.getOwnPropertyDescriptor(
    HTMLElement.prototype,
    "getAnimations",
  );
  Object.defineProperty(HTMLElement.prototype, "getAnimations", {
    configurable: true,
    value: () => [{ finished: new Promise(() => {}), pending: false }],
  });
  try {
    if (error) post.mockRejectedValueOnce(error);
    mount();
    write();
    choose(/Everyone/);
    const dialog = await submit();
    fireEvent.click(within(dialog).getByRole("button", { name: "Send now" }));
    await waitFor(() => expect(dialog).toHaveAttribute("data-closed"));

    const confirm = within(dialog).getByRole("button", {
      name: "Send now",
      hidden: true,
    });
    expect(confirm).toBeEnabled();
    fireEvent.click(confirm);
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 20));
    });
    expect(post).toHaveBeenCalledOnce();
    expect(addToast).toHaveBeenCalledTimes(error ? 0 : 1);
  } finally {
    if (animations) {
      Object.defineProperty(
        HTMLElement.prototype,
        "getAnimations",
        animations,
      );
    } else {
      Reflect.deleteProperty(HTMLElement.prototype, "getAnimations");
    }
  }
});

it("sends the same text again when it is confirmed again after a failure", async () => {
  mount();
  write();
  choose(/Everyone/);
  await sendAndFail(new ApiError("down", 500));

  await submit();
  fireEvent.click(button("Send now"));
  await waitFor(() => expect(push).toHaveBeenCalledOnce());
  expect(post).toHaveBeenCalledTimes(2);
  expect(post.mock.calls[1]).toEqual(post.mock.calls[0]);
});

it("does not pull the user back when they left while it was sending", async () => {
  let answer!: (value: unknown) => void;
  post.mockReturnValueOnce(new Promise((resolve) => (answer = resolve)));
  const { rerender } = mount();
  write();
  choose(/Everyone/);
  await submit();
  fireEvent.click(button("Send now"));

  rerender(tree("en", "hidden"));
  answer({ data: { data: { created_count: 11 } } });
  await waitFor(() => expect(addToast).toHaveBeenCalledOnce());
  expect(push).not.toHaveBeenCalled();

  rerender(tree());
  await waitFor(() => expect(screen.getByLabelText("Title")).toHaveValue(""));
  expect(screen.queryByRole("alertdialog")).toBeNull();
  expect(button("Send")).toBeEnabled();
});

it.each([
  ["no answer", new ApiError("No response from server", 503), "unknown"],
  ["a 422", new ApiError("INVALID_RECIPIENT", 422), "invalid_recipient"],
  ["a 400", new ApiError("Enter a title.", 400), "failed"],
  ["a 403", new ApiError("Forbidden", 403), "forbidden"],
] as const)("reports %s to a user who has left", async (_name, error, key) => {
  let fail!: (error: unknown) => void;
  post.mockReturnValueOnce(new Promise((_, reject) => (fail = reject)));
  const { rerender } = mount();
  write();
  await pick("01");
  await submit();
  fireEvent.click(button("Send now"));

  rerender(tree("en", "hidden"));
  fail(error);
  await waitFor(() =>
    expect(addToast).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        type: "error",
        description: en.notifications.send.errors[key],
      }),
    ),
  );

  // Coming back shows the text again, ready for another attempt.
  rerender(tree());
  await waitFor(() => expect(button("Send")).toBeEnabled());
  expect(screen.getByLabelText("Title")).toHaveValue("Maintenance");
  expect(screen.getByText("1 person selected")).toBeVisible();
  expect(addToast).toHaveBeenCalledOnce();
  expect(push).not.toHaveBeenCalled();
});

it("is locked for a user who comes back while it is still sending", async () => {
  let answer!: (value: unknown) => void;
  post.mockReturnValueOnce(new Promise((resolve) => (answer = resolve)));
  const { rerender } = mount();
  write();
  choose(/Everyone/);
  await submit();
  fireEvent.click(button("Send now"));
  rerender(tree("en", "hidden"));
  rerender(tree());

  await waitFor(() => expect(button("Sending…")).toBeDisabled());
  expect(screen.queryByRole("alertdialog")).toBeNull();
  for (const label of ["Title", "Message"]) {
    expect(screen.getByLabelText(label).closest("[inert]")).not.toBeNull();
  }
  expect(
    screen.getByRole("radio", { name: /Everyone/ }).closest("[inert]"),
  ).not.toBeNull();

  answer({ data: { data: { created_count: 11 } } });
  await waitFor(() => expect(button("Send")).toBeEnabled());
  expect(screen.getByLabelText("Title").closest("[inert]")).toBeNull();
  expect(screen.getByLabelText("Title")).toHaveValue("");
  expect(addToast).toHaveBeenCalledOnce();
  expect(push).not.toHaveBeenCalled();
});

it("refreshes the notifications after a failure, which may have been sent", async () => {
  const invalidate = vi.spyOn(queryClient, "invalidateQueries");
  mount();
  write();
  choose(/Everyone/);
  await sendAndFail(new ApiError("No response from server", 503));

  expect(invalidate).toHaveBeenCalledWith({
    queryKey: notificationQueryKeys.all,
  });
});

it("waits for the account, and drops the text of the previous one", async () => {
  const signIn = (id: string) =>
    act(() =>
      useAuthStore.setState({
        user: { id } as ReturnType<typeof useAuthStore.getState>["user"],
      }),
    );
  useAuthStore.setState({ user: null });
  render(
    <NextIntlClientProvider locale="en" messages={en}>
      <QueryClientProvider client={queryClient}>
        <SendNotificationPage />
      </QueryClientProvider>
    </NextIntlClientProvider>,
  );
  expect(screen.getByRole("heading", { name: "Send notification" })).toBeVisible();
  expect(screen.queryByLabelText("Title")).toBeNull();

  signIn("admin-1");
  write();
  signIn("admin-1");
  expect(screen.getByLabelText("Title")).toHaveValue("Maintenance");

  signIn("admin-2");
  expect(screen.getByLabelText("Title")).toHaveValue("");
  useAuthStore.setState({ user: null });
});

it("offers another try when the people cannot be loaded, without a toast", async () => {
  queryClient.setDefaultOptions({ queries: { retry: false } });
  get.mockRejectedValueOnce(new ApiError("down", 500));
  mount();

  fireEvent.click(await screen.findByRole("button", { name: "Try again" }));
  expect(await person("01")).toBeVisible();
  expect(get.mock.calls[0][1]).toMatchObject({ skipErrorToast: true });
});
