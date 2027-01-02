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
import { ApiError } from "@/lib/errors";
import en from "@/messages/en.json";
import vi_ from "@/messages/vi.json";
import { useAuthStore } from "@/stores/use-auth-store";
import { notificationQueryKeys } from "../hooks/notification-query-keys";
import { SendClinicNotificationPage } from "./SendClinicNotificationPage";

const push = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("@/api/axios-client", () => ({
  default: { get: vi.fn(), post: vi.fn() },
}));
vi.mock("@/components/ui/toast", () => ({ toast: { add: vi.fn() } }));

const get = vi.mocked(axiosClient.get);
const post = vi.mocked(axiosClient.post);
const addToast = vi.mocked(toast.add);

const clinic = (id: string, is_active = true) => ({
  id,
  name: `Clinic ${id}`,
  address: `${id} Main Street`,
  city: "Hue",
  is_active,
});
let assigned: ReturnType<typeof clinic>[];

const signIn = (id: string | null) =>
  act(() =>
    useAuthStore.setState({
      user: (id && { id }) as ReturnType<typeof useAuthStore.getState>["user"],
    }),
  );
const created = (created_count: number) => ({ data: { data: { created_count } } });

beforeEach(() => {
  assigned = [clinic("a"), clinic("b")];
  get.mockReset().mockImplementation(async () => ({
    data: { data: { items: assigned, meta: { total: assigned.length } } },
  }));
  post.mockReset().mockResolvedValue(created(5));
  push.mockReset();
  addToast.mockReset();
  signIn("me");
});

afterEach(() => {
  cleanup();
  queryClient.clear();
  onlineManager.setOnline(true);
  queryClient.setDefaultOptions({
    ...queryClient.getDefaultOptions(),
    queries: { ...queryClient.getDefaultOptions().queries, retry: 1 },
  });
  useAuthStore.setState({ user: null });
  vi.restoreAllMocks();
});

const tree = (locale = "en", mode: "visible" | "hidden" = "visible") => (
  <NextIntlClientProvider locale={locale} messages={locale === "en" ? en : vi_}>
    <QueryClientProvider client={queryClient}>
      <Activity mode={mode}>
        <SendClinicNotificationPage />
      </Activity>
    </QueryClientProvider>
  </NextIntlClientProvider>
);
const mount = (locale?: string) => render(tree(locale));

const button = (name: string) => screen.getByRole("button", { name });
const select = () => screen.findByRole("combobox", { name: "Clinic" });
const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });

function write(title = "Holiday", message = "Closed on Friday") {
  type("Title", title);
  type("Message", message);
}

async function options() {
  fireEvent.click(await select());
  return screen.findAllByRole("option");
}

async function choose(id: string) {
  await options();
  const option = screen.getByRole("option", {
    name: new RegExp(`^Clinic ${id}`),
  });
  fireEvent.pointerDown(option);
  fireEvent.click(option);
  await waitFor(async () =>
    expect(await select()).toHaveTextContent(`Clinic ${id}`),
  );
}

async function submit() {
  // As a real click does; the dialog gives the focus back to it.
  button("Send").focus();
  fireEvent.click(button("Send"));
  return screen.findByRole("alertdialog");
}

async function confirm() {
  await submit();
  fireEvent.click(button("Send now"));
  await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
}

async function writeAndConfirm() {
  await choose("a");
  write();
  await confirm();
}

const description = async () => (await select()).getAttribute("aria-describedby");
const clinicError = async (text: string) => {
  await waitFor(async () =>
    expect(await select()).toHaveAccessibleDescription(
      expect.stringContaining(text),
    ),
  );
  expect(await description()).toContain("error");
};

// Keeps a request open until the test answers it.
function holdRequest() {
  let answer!: (value: unknown) => void;
  let fail!: (error: unknown) => void;
  post.mockReturnValueOnce(
    new Promise((resolve, reject) => {
      answer = resolve;
      fail = reject;
    }),
  );
  return { answer, fail };
}

it("sends only the title and message to the chosen clinic", async () => {
  mount();
  await choose("b");
  write("  Holiday ", " Closed on Friday\n");

  const dialog = await submit();
  expect(dialog).toHaveTextContent(
    "“Holiday” will be sent to all customers of Clinic b.",
  );
  expect(post).not.toHaveBeenCalled();
  fireEvent.click(button("Send now"));

  await waitFor(() =>
    expect(push).toHaveBeenCalledWith("/clinic-admin/notifications"),
  );
  expect(post.mock.calls).toEqual([
    [
      "/api/clinics/b/notifications",
      { title: "Holiday", message: "Closed on Friday" },
      { skipErrorToast: true },
    ],
  ]);
  expect(addToast).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({
      type: "success",
      description: expect.stringMatching(/^Notification sent to 5 customers of Clinic b\./),
    }),
  );
  // Next.js may show this page again, which must not offer the same text.
  expect(screen.getByLabelText("Title")).toHaveValue("");
  expect(await select()).toHaveTextContent("Choose a clinic");
});

it("says that all customers of the clinic receive it", async () => {
  mount();
  expect(await select()).toHaveAccessibleDescription(
    "The notification goes to all customers of this clinic.",
  );
});

it("asks for every clinic at once, not one page", async () => {
  assigned = Array.from({ length: 30 }, (_, i) => clinic(`n${i}`));
  mount();
  expect(await options()).toHaveLength(30);
  expect(get).toHaveBeenCalledExactlyOnceWith(
    "/api/clinics/assigned",
    expect.objectContaining({
      params: { page: 1, limit: -1, sort_by: "name", sort_order: "ASC" },
    }),
  );
});

it("starts with the only clinic, also for the next notification", async () => {
  assigned = [clinic("a")];
  mount();
  expect(await select()).toHaveTextContent("Clinic a");
  write();
  await confirm();

  expect(post.mock.calls[0][0]).toBe("/api/clinics/a/notifications");
  expect(await select()).toHaveTextContent("Clinic a");
});

it("does not guess between several clinics, and shows all errors at once", async () => {
  mount();
  expect(await select()).toHaveTextContent("Choose a clinic");
  write("   ", "\n ");
  fireEvent.click(button("Send"));

  await clinicError("Choose a clinic.");
  expect(screen.getByText("Enter a title.")).toBeVisible();
  expect(screen.getByText("Enter a message.")).toBeVisible();
  expect(await select()).toHaveFocus();
  expect(screen.queryByRole("alertdialog")).toBeNull();

  await choose("a");
  await waitFor(async () =>
    expect(await description()).not.toContain("error"),
  );
  expect(post).not.toHaveBeenCalled();
});

it("marks an inactive clinic and does not let it be chosen", async () => {
  assigned = [clinic("a"), clinic("b", false)];
  mount();
  const [, inactive] = await options();
  expect(inactive).toHaveTextContent("Clinic b (Inactive)");
  expect(inactive).toHaveAttribute("aria-disabled", "true");
  fireEvent.click(inactive);
  expect(screen.getByText("Choose a clinic")).toBeInTheDocument();
});

it("explains before sending that the only clinic is inactive", async () => {
  assigned = [clinic("a", false)];
  mount();
  await clinicError("This clinic is inactive");
  write();
  fireEvent.click(button("Send"));

  await waitFor(async () => expect(await select()).toHaveFocus());
  expect(screen.queryByRole("alertdialog")).toBeNull();
  expect(post).not.toHaveBeenCalled();
});

it("tells someone without a clinic, and has no form", async () => {
  assigned = [];
  mount();
  expect(await screen.findByText(/^No clinic is assigned to you/)).toBeVisible();
  expect(screen.queryByLabelText("Title")).toBeNull();
});

it("shows that the clinics are loading, then offers another try", async () => {
  queryClient.setDefaultOptions({
    ...queryClient.getDefaultOptions(),
    queries: { ...queryClient.getDefaultOptions().queries, retry: false },
  });
  get.mockRejectedValueOnce(new ApiError("down", 500));
  mount();
  expect(screen.getByText("Loading your clinics…")).toBeInTheDocument();
  expect(screen.queryByLabelText("Title")).toBeNull();

  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Couldn’t load your clinics.",
  );
  fireEvent.click(button("Try again"));
  expect(await select()).toBeVisible();
});

it("does not present an empty clinic as a success", async () => {
  post.mockResolvedValueOnce(created(0));
  mount();
  await writeAndConfirm();

  await clinicError("No one was notified: this clinic has no customers yet.");
  await waitFor(async () => expect(await select()).toHaveFocus());
  expect(addToast).not.toHaveBeenCalled();
  expect(push).not.toHaveBeenCalled();

  // The same text can go to another clinic.
  await choose("b");
  expect(await description()).not.toContain("error");
  await confirm();
  expect(post.mock.calls[1]).toEqual([
    "/api/clinics/b/notifications",
    { title: "Holiday", message: "Closed on Friday" },
    { skipErrorToast: true },
  ]);
  expect(push).toHaveBeenCalledOnce();
});

it("drops a clinic that is gone, without choosing the one that is left", async () => {
  mount();
  await choose("a");
  write();
  post.mockImplementationOnce(async () => {
    assigned = [clinic("b")];
    throw new ApiError("Clinic not found", 404);
  });
  await confirm();

  await clinicError("no longer exists or is no longer assigned to you");
  await waitFor(async () =>
    expect(await select()).toHaveTextContent("Choose a clinic"),
  );
  await waitFor(async () => expect(await select()).toHaveFocus());
  expect(screen.getByLabelText("Title")).toHaveValue("Holiday");
  expect(screen.getByLabelText("Message")).toHaveValue("Closed on Friday");
  expect(addToast).not.toHaveBeenCalled();

  fireEvent.click(button("Send"));
  await clinicError("Choose a clinic.");
  expect(post).toHaveBeenCalledOnce();
});

it("does not replace a sole clinic that is gone by another one", async () => {
  assigned = [clinic("a")];
  mount();
  await select();
  write();
  post.mockImplementationOnce(async () => {
    assigned = [clinic("b")];
    throw new ApiError("Clinic not found", 404);
  });
  await confirm();

  await waitFor(async () =>
    expect(await select()).toHaveTextContent("Choose a clinic"),
  );
});

it("keeps the text and the reason when the last clinic is gone", async () => {
  assigned = [clinic("a")];
  mount();
  await select();
  write();
  post.mockImplementationOnce(async () => {
    assigned = [];
    throw new ApiError("Clinic not found", 404);
  });
  await confirm();

  await waitFor(async () =>
    expect(await select()).toHaveTextContent("Choose a clinic"),
  );
  await clinicError("Nothing was sent: this clinic no longer exists");
  expect(screen.getByLabelText("Title")).toHaveValue("Holiday");
});

it("shows a clinic that has just become inactive as inactive", async () => {
  mount();
  await choose("a");
  write();
  post.mockImplementationOnce(async () => {
    assigned = [clinic("a", false), clinic("b")];
    throw new ApiError("CLINIC_INACTIVE", 422);
  });
  await confirm();

  await clinicError("This clinic is inactive, so it can’t send notifications.");
  await waitFor(() => expect(get).toHaveBeenCalledTimes(2));
  await waitFor(async () =>
    expect((await options())[0]).toHaveTextContent("Clinic a (Inactive)"),
  );
});

it.each([
  ["en", "Enter a title., Enter a message."],
  ["vi", "Vui lòng nhập tiêu đề., Vui lòng nhập nội dung."],
])("puts a 400 next to its fields (%s)", async (locale, serverMessage) => {
  assigned = [clinic("a")];
  const t = (locale === "en" ? en : vi_).notifications.send;
  post.mockRejectedValueOnce(new ApiError(serverMessage, 400));
  mount(locale);
  const title = await screen.findByLabelText(t.fields.title);
  type(t.fields.title, "x");
  type(t.fields.message, "y");
  fireEvent.click(button(t.submit));
  await screen.findByRole("alertdialog");
  fireEvent.click(button(t.confirm.submit));

  await waitFor(() =>
    expect(title).toHaveAccessibleDescription(t.errors.title),
  );
  expect(screen.getByLabelText(t.fields.message)).toHaveAccessibleDescription(
    t.errors.message,
  );
  expect(screen.queryByText(t.errors.failed)).toBeNull();
  await waitFor(() => expect(title).toHaveFocus());
});

it.each([
  ["an unknown 400", new ApiError("Field x is not allowed.", 400), /wasn’t sent/],
  ["a 403", new ApiError("Forbidden", 403), /isn’t allowed/],
  ["a 500", new ApiError("down", 500), /may already have it/],
  ["no answer", new ApiError("No response from server", 503), /may already have it/],
])("shows one message for %s and never retries", async (_name, error, text) => {
  post.mockRejectedValueOnce(error);
  mount();
  await writeAndConfirm();

  expect(screen.getByRole("alert")).toHaveTextContent(text);
  expect(screen.getByLabelText("Title")).toHaveValue("Holiday");
  expect(await select()).toHaveTextContent("Clinic a");
  expect(post).toHaveBeenCalledOnce();
  expect(addToast).not.toHaveBeenCalled();
  // Only a problem with the clinic asks for the clinics again.
  expect(get).toHaveBeenCalledOnce();
});

it("fails at once without a connection, and sends nothing later", async () => {
  mount();
  await choose("a");
  write();
  post.mockRejectedValueOnce(new ApiError("No response from server", 503));
  act(() => onlineManager.setOnline(false));
  await confirm();

  expect(screen.getByRole("alert")).toHaveTextContent(/may already have it/);
  expect(screen.getByLabelText("Title")).toHaveValue("Holiday");
  expect(screen.getByLabelText("Message")).toHaveValue("Closed on Friday");
  expect(await select()).toHaveTextContent("Clinic a");

  // Long enough for a request that was waiting for the connection to leave.
  await act(async () => {
    onlineManager.setOnline(true);
    await new Promise((resolve) => setTimeout(resolve, 30));
  });
  expect(post).toHaveBeenCalledOnce();
  expect(push).not.toHaveBeenCalled();
});

it("sends once however often the button is pressed", async () => {
  const { answer } = holdRequest();
  mount();
  await choose("a");
  write();
  await submit();

  const send = button("Send now");
  // Dispatched together, before React can disable the button.
  send.click();
  send.click();
  await waitFor(() => expect(button("Sending…")).toBeDisabled());
  fireEvent.keyDown(screen.getByRole("alertdialog"), { key: "Escape" });
  expect(screen.getByRole("alertdialog")).toBeVisible();

  answer(created(5));
  await waitFor(() => expect(push).toHaveBeenCalledOnce());
  expect(post).toHaveBeenCalledOnce();
  expect(addToast).toHaveBeenCalledOnce();
});

it.each([
  ["a success", () => post.mockResolvedValueOnce(created(5))],
  ["an empty clinic", () => post.mockResolvedValueOnce(created(0))],
  ["a failure", () => post.mockRejectedValueOnce(new ApiError("down", 500))],
  ["a 404", () => post.mockRejectedValueOnce(new ApiError("gone", 404))],
])("ignores a click while the dialog fades out after %s", async (_name, prepare) => {
  // The animation never ends, so the closed dialog stays in the page.
  const original = Object.getOwnPropertyDescriptor(
    HTMLElement.prototype,
    "getAnimations",
  );
  prepare();
  mount();
  await choose("a");
  write();
  Object.defineProperty(HTMLElement.prototype, "getAnimations", {
    configurable: true,
    value: () => [{ finished: new Promise(() => {}), pending: false }],
  });
  try {
    const dialog = await submit();
    fireEvent.click(within(dialog).getByRole("button", { name: "Send now" }));
    await waitFor(() => expect(dialog).toHaveAttribute("data-closed"));

    const again = within(dialog).getByRole("button", {
      name: "Send now",
      hidden: true,
    });
    expect(again).toBeEnabled();
    fireEvent.click(again);
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 20));
    });
    expect(post).toHaveBeenCalledOnce();
  } finally {
    if (original) {
      Object.defineProperty(HTMLElement.prototype, "getAnimations", original);
    } else {
      Reflect.deleteProperty(HTMLElement.prototype, "getAnimations");
    }
  }
});

it("sends the same text again when it is confirmed again", async () => {
  post.mockRejectedValueOnce(new ApiError("down", 500));
  mount();
  await writeAndConfirm();
  await confirm();

  expect(post).toHaveBeenCalledTimes(2);
  expect(post.mock.calls[1]).toEqual(post.mock.calls[0]);
  expect(push).toHaveBeenCalledOnce();
});

it("does not pull the user back when they left while it was sending", async () => {
  const { answer } = holdRequest();
  const { rerender } = mount();
  await choose("a");
  write();
  await submit();
  fireEvent.click(button("Send now"));

  rerender(tree("en", "hidden"));
  answer(created(5));
  await waitFor(() =>
    expect(addToast).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ type: "success" }),
    ),
  );
  expect(push).not.toHaveBeenCalled();

  rerender(tree());
  await waitFor(() => expect(screen.getByLabelText("Title")).toHaveValue(""));
  expect(screen.queryByRole("alertdialog")).toBeNull();
});

it.each([
  ["no answer", new ApiError("No response from server", 503), /may already have it/],
  ["a 404", new ApiError("gone", 404), /no longer assigned to you/],
  ["a 422", new ApiError("CLINIC_INACTIVE", 422), /is inactive/],
  ["a 400", new ApiError("Enter a title.", 400), /wasn’t sent/],
  ["an empty clinic", 0, /has no customers yet/],
])("reports %s to a user who has left", async (_name, result, text) => {
  const { answer, fail } = holdRequest();
  const { rerender } = mount();
  await choose("a");
  write();
  await submit();
  fireEvent.click(button("Send now"));

  rerender(tree("en", "hidden"));
  if (typeof result === "number") answer(created(result));
  else fail(result);
  await waitFor(() =>
    expect(addToast).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        type: "error",
        description: expect.stringMatching(text),
      }),
    ),
  );

  rerender(tree());
  await waitFor(() => expect(button("Send")).toBeEnabled());
  expect(screen.getByLabelText("Title")).toHaveValue("Holiday");
  expect(addToast).toHaveBeenCalledOnce();
  expect(push).not.toHaveBeenCalled();
});

it("locks every field for a user who comes back while it is sending", async () => {
  const { answer } = holdRequest();
  const { rerender } = mount();
  await choose("a");
  write();
  await submit();
  fireEvent.click(button("Send now"));
  rerender(tree("en", "hidden"));
  rerender(tree());

  await waitFor(() => expect(button("Sending…")).toBeDisabled());
  for (const label of ["Clinic", "Title", "Message"]) {
    expect(screen.getByLabelText(label).closest("[inert]")).not.toBeNull();
  }

  answer(created(5));
  await waitFor(() => expect(button("Send")).toBeEnabled());
  expect(screen.getByLabelText("Clinic").closest("[inert]")).toBeNull();
  expect(push).not.toHaveBeenCalled();
});

it("shows neither the draft nor the clinics of the previous account", async () => {
  mount();
  await choose("a");
  write();
  signIn("me");
  expect(screen.getByLabelText("Title")).toHaveValue("Holiday");

  let load!: () => void;
  get.mockImplementationOnce(async () => {
    await new Promise<void>((resolve) => (load = resolve));
    return { data: { data: { items: [clinic("c")], meta: { total: 1 } } } };
  });
  signIn("someone-else");
  // Not even while the clinics of this account are loading.
  expect(screen.queryByRole("combobox")).toBeNull();
  await waitFor(() => expect(load).toBeDefined());
  load();
  expect(await select()).toHaveTextContent("Clinic c");
  expect(screen.getByLabelText("Title")).toHaveValue("");
});

it("drops the draft when the clinics of the next account are already known", async () => {
  signIn("someone-else");
  mount();
  await select();
  signIn("me");
  await choose("a");
  write();

  signIn("someone-else");
  expect(await select()).toHaveTextContent("Choose a clinic");
  expect(screen.getByLabelText("Title")).toHaveValue("");
});

it("waits until the account is known", async () => {
  signIn(null);
  mount();
  expect(screen.getByRole("heading", { name: "Notify customers" })).toBeVisible();
  expect(get).not.toHaveBeenCalled();

  signIn("me");
  expect(await select()).toBeVisible();
});

it("looks for new clinics whenever the page is shown again", async () => {
  assigned = [clinic("a")];
  const { rerender } = mount();
  expect(await select()).toHaveTextContent("Clinic a");

  rerender(tree("en", "hidden"));
  assigned = [clinic("a"), clinic("b")];
  rerender(tree());
  // It was never chosen, and now there is a choice.
  await waitFor(async () =>
    expect(await select()).toHaveTextContent("Choose a clinic"),
  );
});

// Leaves the page, and comes back once the assignments have changed.
async function returnTo(
  rerender: (ui: React.ReactElement) => void,
  clinics: typeof assigned,
) {
  const loaded = get.mock.calls.length;
  rerender(tree("en", "hidden"));
  assigned = clinics;
  rerender(tree());
  await waitFor(() => expect(get.mock.calls.length).toBeGreaterThan(loaded));
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 20));
  });
}

it.each([
  ["replaces the only one", [clinic("a")], [clinic("b")]],
  ["is the only one left", [clinic("a"), clinic("b")], [clinic("b")]],
])("does not give the written text to a clinic that %s", async (_name, before, after) => {
  assigned = before;
  const { rerender } = mount();
  await select();
  write();
  await returnTo(rerender, after);

  expect(await select()).toHaveTextContent("Choose a clinic");
  expect(screen.getByLabelText("Title")).toHaveValue("Holiday");
  expect(screen.getByLabelText("Message")).toHaveValue("Closed on Friday");

  // What the field shows is also what would be sent.
  fireEvent.click(button("Send"));
  await clinicError("Choose a clinic.");
  expect(screen.queryByRole("alertdialog")).toBeNull();

  await choose("b");
  expect(await submit()).toHaveTextContent("all customers of Clinic b.");
  fireEvent.click(button("Send now"));
  await waitFor(() => expect(push).toHaveBeenCalledOnce());
  expect(post.mock.calls.map(([url]) => url)).toEqual([
    "/api/clinics/b/notifications",
  ]);
});

it("does not give the text to another clinic when the list is loaded again on the page", async () => {
  assigned = [clinic("a")];
  mount();
  await select();
  type("Message", "Closed on Friday");
  assigned = [clinic("b")];
  await act(() => queryClient.invalidateQueries({ queryKey: ["clinics"] }));

  await waitFor(async () =>
    expect(await select()).toHaveTextContent("Choose a clinic"),
  );
  expect(screen.getByLabelText("Message")).toHaveValue("Closed on Friday");
});

it("keeps the only clinic, and the text, when nothing has changed", async () => {
  assigned = [clinic("a")];
  const { rerender } = mount();
  await select();
  write();
  await returnTo(rerender, [clinic("a")]);

  expect(await select()).toHaveTextContent("Clinic a");
  expect(await submit()).toHaveTextContent("all customers of Clinic a.");
});

it("starts with the new only clinic while nothing is written", async () => {
  assigned = [clinic("a")];
  const { rerender } = mount();
  await select();
  write();
  write("", "");
  await returnTo(rerender, [clinic("b")]);

  expect(await select()).toHaveTextContent("Clinic b");
});

it("stops asking for a clinic once there is one in the field", async () => {
  const { rerender } = mount();
  await select();
  fireEvent.click(button("Send"));
  await clinicError("Choose a clinic.");
  await returnTo(rerender, [clinic("b")]);

  expect(await select()).toHaveTextContent("Clinic b");
  expect(await description()).not.toContain("error");
  expect(await select()).toHaveAttribute("aria-invalid", "false");
});

it("says that no clinic is left, also after another attempt", async () => {
  assigned = [clinic("a")];
  const { rerender } = mount();
  await select();
  write();
  await returnTo(rerender, []);

  const none = "No clinic is assigned to you, so there is no one to notify.";
  expect(await select()).toHaveAccessibleDescription(none);
  fireEvent.click(button("Send"));
  await waitFor(async () => expect(await select()).toHaveFocus());
  expect(await select()).toHaveAccessibleDescription(none);
  expect(await select()).toHaveAttribute("aria-invalid", "true");
  expect(screen.getByLabelText("Title")).toHaveValue("Holiday");
  expect(post).not.toHaveBeenCalled();

  // There is nothing to choose from.
  fireEvent.click(await select());
  expect(await select()).toHaveAttribute("aria-expanded", "false");
  expect(screen.queryByRole("listbox")).toBeNull();
});

it("can close a list that became empty while it was open", async () => {
  assigned = [clinic("a")];
  mount();
  await options();
  expect(await select()).toHaveAttribute("aria-expanded", "true");
  assigned = [];
  await act(() => queryClient.invalidateQueries({ queryKey: ["clinics"] }));
  await waitFor(() => expect(screen.queryByRole("option")).toBeNull());

  fireEvent.keyDown(screen.getByRole("listbox"), { key: "Escape" });
  await waitFor(async () =>
    expect(await select()).toHaveAttribute("aria-expanded", "false"),
  );
  fireEvent.click(await select());
  expect(await select()).toHaveAttribute("aria-expanded", "false");
});

it.each([
  ["is gone", () => Promise.reject(new ApiError("gone", 404)), "no longer exists"],
  ["is inactive", () => Promise.reject(new ApiError("off", 422)), "inactive"],
  ["has no customers", () => Promise.resolve(created(0)), "No one was notified"],
])("does not blame the next clinic when the last one %s", async (_name, answer, text) => {
  assigned = [clinic("a")];
  const { rerender } = mount();
  await select();
  write();
  post.mockImplementationOnce(answer);
  await confirm();
  await clinicError(text);
  await returnTo(rerender, [clinic("b")]);
  write("", "");

  // The message is still about the clinic that was sent to.
  expect(await select()).toHaveTextContent("Choose a clinic");
  await clinicError(text);
  await choose("b");
  expect(await description()).not.toContain("error");
});

it("says both why nothing was sent and that no clinic is left", async () => {
  assigned = [clinic("a")];
  mount();
  await select();
  write();
  post.mockImplementationOnce(async () => {
    assigned = [];
    throw new ApiError("Clinic not found", 404);
  });
  await confirm();

  await clinicError("No clinic is assigned to you");
  await clinicError("Nothing was sent: this clinic no longer exists");
});

it.each([
  ["a 500", new ApiError("down", 500), vi_.notifications.clinic_send.errors.unknown],
  ["a 403", new ApiError("no", 403), vi_.notifications.send.errors.forbidden],
])("shows the message for %s in the language that is chosen later", async (_name, error, text) => {
  post.mockRejectedValueOnce(error);
  const { rerender } = mount();
  await writeAndConfirm();
  rerender(tree("vi"));

  expect(screen.getByRole("alert")).toHaveTextContent(text);
});

it("reports an empty clinic once to a user who has come back", async () => {
  const { answer } = holdRequest();
  const { rerender } = mount();
  await choose("a");
  write();
  await submit();
  fireEvent.click(button("Send now"));
  rerender(tree("en", "hidden"));
  rerender(tree());
  answer(created(0));

  await clinicError("No one was notified");
  expect(addToast).not.toHaveBeenCalled();
  expect(push).not.toHaveBeenCalled();
});

it("returns to the list after sending, also for a user who once left", async () => {
  const { rerender } = mount();
  await returnTo(rerender, assigned);
  await writeAndConfirm();
  expect(push).toHaveBeenCalledOnce();
});

it("forgets the last failure at the next attempt", async () => {
  post.mockRejectedValueOnce(new ApiError("down", 500));
  mount();
  await writeAndConfirm();
  expect(screen.getByRole("alert")).toBeVisible();

  await submit();
  expect(screen.queryByText(/may already have it/)).toBeNull();
});

it("returns the focus to the button when a later attempt is cancelled", async () => {
  post.mockResolvedValueOnce(created(0));
  mount();
  await writeAndConfirm();
  await waitFor(async () => expect(await select()).toHaveFocus());

  fireEvent.keyDown(await submit(), { key: "Escape" });
  await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
  await waitFor(() => expect(button("Send")).toHaveFocus());
});

it("refreshes the notifications after a failure, which may have been sent", async () => {
  const invalidate = vi.spyOn(queryClient, "invalidateQueries");
  post.mockRejectedValueOnce(new ApiError("No response from server", 503));
  mount();
  await writeAndConfirm();
  expect(invalidate).toHaveBeenCalledWith({
    queryKey: notificationQueryKeys.all,
  });
});

it("marks the clinic as invalid only while there is a problem", async () => {
  mount();
  expect(await select()).toHaveAttribute("aria-invalid", "false");
  fireEvent.click(button("Send"));
  await waitFor(async () =>
    expect(await select()).toHaveAttribute("aria-invalid", "true"),
  );
});
