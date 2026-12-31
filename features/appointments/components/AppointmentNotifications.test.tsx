import { QueryClientProvider } from "@tanstack/react-query";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import Cookies from "js-cookie";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { clearAuthSession } from "@/api/auth-session";
import axiosClient from "@/api/axios-client";
import queryClient from "@/api/query-client";
import { NotificationBell } from "@/features/notifications/components/NotificationBell";
import type { UserRole } from "@/features/profile/types/profile-user.types";
import { ApiError } from "@/lib/errors";
import en from "@/messages/en.json";
import { useAuthStore } from "@/stores/use-auth-store";
import { Booking } from "./AppointmentForm";
import { Appointments } from "./Appointments";

const navigation = vi.hoisted(() => ({ params: {} as { id?: string } }));

vi.mock("next/navigation", () => ({
  usePathname: () => "/",
  useRouter: () => ({ replace: vi.fn() }),
  useParams: () => navigation.params,
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock("@/api/axios-client", () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn() },
}));
vi.mock("@/components/ui/toast", () => ({ toast: { add: vi.fn() } }));

const get = vi.mocked(axiosClient.get);
const post = vi.mocked(axiosClient.post);
const patch = vi.mocked(axiosClient.patch);

const userId = crypto.randomUUID();
const appointmentId = crypto.randomUUID();
const pet = {
  id: crypto.randomUUID(),
  name: "Mochi",
  species: "Cat",
  breed: null,
  gender: null,
  date_of_birth: null,
  weight: null,
  color: null,
  notes: null,
  avatar_url: null,
};
const clinic = { id: crypto.randomUUID(), name: "Happy Paws", is_active: true };
const service = {
  id: crypto.randomUUID(),
  clinic_id: clinic.id,
  name: "Exam",
  price: 100000,
  is_active: true,
};

// What the server holds; the mocked API reads and changes it.
let status: string;
let notes: string | null;
let unread: number;
let countUnread: () => Promise<number>;

const page = (items: unknown[], total = items.length) => ({
  items,
  meta: { page: 1, limit: 100, total, total_pages: 1 },
});

const appointment = () => ({
  id: appointmentId,
  status,
  pet,
  clinic,
  clinic_service: service,
  requested_by: { id: userId, full_name: "Owner" },
  appointment_date: "2099-03-12",
  service_name_snapshot: service.name,
  symptoms: null,
  notes,
});

function respond(url: string): unknown {
  if (url === "/api/profile") {
    return { id: userId, roles: useAuthStore.getState().roles };
  }
  if (url === "/api/pets") return page([pet]);
  if (url === "/api/clinics") return page([clinic]);
  if (url.endsWith("/services")) return page([service]);
  if (url.endsWith("/status-history")) return [];
  return appointment();
}

function mount(screenUnderTest: React.ReactNode, role: UserRole) {
  const payload = btoa(JSON.stringify({ roles: [role] }));
  Cookies.set("accessToken", `header.${payload}.signature`);
  useAuthStore.getState().setSession(
    {
      id: userId,
      email: "user@example.com",
      full_name: "User",
      phone: "",
      avatar_url: null,
      roles: [role],
      created_at: "",
      updated_at: "",
    },
    [role],
  );

  render(
    <NextIntlClientProvider
      locale="en"
      messages={en}
      timeZone="Asia/Ho_Chi_Minh"
    >
      <QueryClientProvider client={queryClient}>
        <NotificationBell />
        {screenUnderTest}
      </QueryClientProvider>
    </NextIntlClientProvider>,
  );
}

async function confirmAction(label: string) {
  const trigger = await screen.findByRole("button", { name: label });
  // jsdom lacks the native dialog methods.
  const dialog = document.querySelector("dialog")!;
  dialog.showModal = () => {
    dialog.open = true;
  };
  dialog.close = () => {
    dialog.open = false;
  };
  fireEvent.click(trigger);
  const reason = screen.queryByRole("textbox");
  if (reason) fireEvent.change(reason, { target: { value: "Closed" } });
  fireEvent.click(await screen.findByRole("button", { name: "Confirm" }));
}

async function chooseOption(trigger: HTMLElement, name: RegExp | string) {
  fireEvent.click(trigger);
  const option = await screen.findByRole("option", { name });
  fireEvent.pointerDown(option);
  fireEvent.click(option);
}

async function saveNotes(value: string) {
  fireEvent.click(await screen.findByRole("button", { name: "Edit request" }));
  await waitFor(() =>
    expect(screen.getByRole("button", { name: "Save changes" })).toBeEnabled(),
  );
  fireEvent.change(screen.getByLabelText("Notes (optional)"), {
    target: { value },
  });
  fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
}

// Any notification for the viewer, not one about their own action: the server
// sends that to somebody else. The bell shows it only after a refetch.
const receiveNotification = () => {
  unread += 1;
};

const findBell = (count: number) =>
  screen.findByRole("button", { name: `Notifications, ${count} unread` });

beforeEach(() => {
  clearAuthSession();
  navigation.params = { id: appointmentId };
  status = "PENDING";
  notes = null;
  unread = 1;
  countUnread = async () => unread;

  get.mockReset().mockImplementation(async (url) => ({
    data: {
      code: 200,
      message: "Success",
      data:
        url === "/api/notifications"
          ? page([], await countUnread())
          : respond(url),
    },
  }));
  post.mockReset().mockImplementation(async () => ({
    data: { data: appointment() },
  }));
  patch.mockReset().mockResolvedValue({ data: {} });
});

afterEach(() => {
  cleanup();
  clearAuthSession();
  queryClient.clear();
});

describe("refreshing notifications after an appointment changes", () => {
  it.each([
    ["customer", "CUSTOMER", "PENDING", "Cancel appointment"],
    ["clinic-admin", "CLINIC_ADMIN", "PENDING", "Approve request"],
    ["clinic-admin", "CLINIC_ADMIN", "PENDING", "Decline request"],
    ["clinic-admin", "CLINIC_ADMIN", "CONFIRMED", "Cancel appointment"],
    ["clinic-admin", "CLINIC_ADMIN", "CONFIRMED", "Mark as completed"],
    ["admin", "ADMIN", "PENDING", "Approve request"],
    ["admin", "ADMIN", "PENDING", "Decline request"],
    ["admin", "ADMIN", "PENDING", "Cancel appointment"],
    ["admin", "ADMIN", "CONFIRMED", "Mark as completed"],
  ] as const)(
    "updates the bell on the %s screen (%s, %s): %s",
    async (area, role, current, label) => {
      status = current;
      mount(<Appointments area={area} />, role);
      await findBell(1);
      // Wait for the appointment detail page to finish loading before acting.
      await screen.findByRole("heading", { level: 1, name: /Mochi/ });
      receiveNotification();

      await confirmAction(label);

      expect(await findBell(2)).toBeInTheDocument();
    },
  );

  it("updates the bell after a booking", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-15T12:00:00Z"));
    try {
      mount(<Booking userId={userId} initialClinic={clinic.id} />, "CUSTOMER");
      await findBell(1);
      receiveNotification();
      await waitFor(() =>
        expect(
          screen.getByRole("button", { name: "Review your request" }),
        ).toBeEnabled(),
      );
      const comboboxes = screen.getAllByRole("combobox");
      await chooseOption(comboboxes[0], /Mochi · Cat/);
      await chooseOption(comboboxes[2], /Exam/);
      fireEvent.click(screen.getByLabelText(/^Preferred date/));
      fireEvent.click(
        await screen.findByRole("button", { name: /December 20th, 2026/ }),
      );
      fireEvent.click(
        screen.getByRole("button", { name: "Review your request" }),
      );
      fireEvent.click(await screen.findByRole("button", { name: "Send request" }));

      expect(await findBell(2)).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it("updates the bell when somebody else changed the appointment first", async () => {
    post.mockImplementation(async () => {
      status = "CONFIRMED";
      receiveNotification();
      throw new ApiError("Conflict", 409);
    });
    mount(<Appointments area="customer" />, "CUSTOMER");
    await findBell(1);
    await screen.findByRole("heading", { level: 1, name: /Mochi/ });

    await confirmAction("Cancel appointment");

    expect(await findBell(2)).toBeInTheDocument();
    expect(await screen.findByText("Confirmed")).toBeInTheDocument();
  });

  it("updates the bell and the details after an edit", async () => {
    patch.mockImplementation(async () => {
      notes = "Bring records";
      return { data: {} };
    });
    mount(<Appointments area="customer" />, "CUSTOMER");
    await findBell(1);
    await screen.findByRole("heading", { level: 1, name: /Mochi/ });
    receiveNotification();

    await saveNotes("Bring records");

    expect(await findBell(2)).toBeInTheDocument();
    // Back on the details, which show the saved text.
    expect(
      await screen.findByRole("button", { name: "Edit request" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Bring records")).toBeInTheDocument();
  });

  it("updates the bell and the status when an edit comes too late", async () => {
    patch.mockImplementation(async () => {
      status = "CONFIRMED";
      receiveNotification();
      throw new ApiError("Conflict", 409);
    });
    mount(<Appointments area="customer" />, "CUSTOMER");
    await findBell(1);
    await screen.findByRole("heading", { level: 1, name: /Mochi/ });

    await saveNotes("Bring records");

    expect(await findBell(2)).toBeInTheDocument();
    expect(await screen.findByText("Confirmed")).toBeInTheDocument();
  });

  it("leaves the notifications alone when the change is refused", async () => {
    post.mockRejectedValue(new ApiError("Unprocessable", 422));
    mount(<Appointments area="clinic-admin" />, "CLINIC_ADMIN");
    await findBell(1);
    await screen.findByRole("heading", { level: 1, name: /Mochi/ });
    const requests = () =>
      get.mock.calls.filter(([url]) => url === "/api/notifications").length;
    const before = requests();

    await confirmAction("Approve request");

    await screen.findByText("Check the request and try again.");
    expect(requests()).toBe(before);
  });

  it("does not wait for the notifications before the next action", async () => {
    mount(<Appointments area="clinic-admin" />, "CLINIC_ADMIN");
    await findBell(1);
    await screen.findByRole("heading", { level: 1, name: /Mochi/ });
    countUnread = () => new Promise(() => {});
    post.mockImplementation(async () => {
      status = "CONFIRMED";
      return { data: {} };
    });

    await confirmAction("Approve request");

    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "Mark as completed" }),
      ).toBeEnabled(),
    );
  });
});
