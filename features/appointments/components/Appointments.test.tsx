import { afterEach, expect, test, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { NextIntlClientProvider } from "next-intl";
import messages from "@/messages/en.json";
import axios from "@/api/axios-client";
import Cookies from "js-cookie";
import { Booking } from "./AppointmentForm";
import { VisitDetails } from "./VisitDetails";
import { Appointments } from "./Appointments";

const replace = vi.hoisted(() => vi.fn());
function tokenWithRoles(roles: string[]) {
  const bytes = new TextEncoder().encode(JSON.stringify({ roles }));
  const payload = btoa(String.fromCharCode(...bytes))
    .replace(/-/g, "+")
    .replace(/_/g, "/")
    .replace(/=/g, "");
  return `header.${payload}.signature`;
}
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace, push: vi.fn() }),
  useParams: () => ({}),
  useSearchParams: () => new URLSearchParams("status=PENDING"),
}));
vi.mock("@/api/axios-client", () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn() },
}));
vi.mock("@/components/ui/toast", () => ({ toast: { add: vi.fn() } }));

const id = crypto.randomUUID();
const pet = {
  id: crypto.randomUUID(),
  name: "Mít",
  species: "Cat",
  breed: null,
  gender: null,
  date_of_birth: null,
  weight: null,
  color: null,
  notes: null,
  avatar_url: null,
};
const clinic = { id: crypto.randomUUID(), name: "An Nhiên", is_active: true };
const service = {
  id: crypto.randomUUID(),
  clinic_id: clinic.id,
  name: "Exam",
  price: 100000,
  is_active: true,
};
const visit = {
  id,
  pet,
  clinic,
  clinic_service: service,
  status: "PENDING",
  requested_by: { id, full_name: "Owner" },
  appointment_date: "2099-03-12",
  service_name_snapshot: "Exam",
  notes: null,
  symptoms: null,
};
const viewer = {
  user: id,
  staff: false,
  admin: false,
  path: "/customer/appointments",
};

afterEach(() => {
  cleanup();
  Cookies.remove("accessToken");
  vi.resetAllMocks();
});

function mount(element: React.ReactNode, status = "PENDING") {
  Cookies.set("accessToken", tokenWithRoles(["CUSTOMER"]));
  const data = { ...visit, status };
  const list = (item: unknown) => ({
    items: [item],
    meta: { page: 1, limit: 100, total_pages: 1, total: 1 },
  });
  vi.mocked(axios.get).mockImplementation(async (url) => {
    const result =
      url === "/api/profile"
        ? { id, roles: ["CUSTOMER"] }
        : url === "/api/pets"
          ? list(pet)
          : url === "/api/clinics"
            ? list(clinic)
            : url.endsWith("/services")
              ? list(service)
              : url.endsWith("/status-history")
                ? [
                    {
                      id,
                      new_status: status,
                      changed_by: { full_name: "Reviewer" },
                      created_at: "2026-12-18T00:00:00Z",
                    },
                  ]
                : url.includes("?")
                  ? list(data)
                  : data;
    return { data: { code: 200, message: "Success", data: result } };
  });
  vi.mocked(axios.post).mockResolvedValue({ data: { data } });
  vi.mocked(axios.patch).mockResolvedValue({ data: { data } });
  render(
    <NextIntlClientProvider
      locale="en"
      messages={messages}
      timeZone="Asia/Ho_Chi_Minh"
    >
      <QueryClientProvider
        client={
          new QueryClient({
            defaultOptions: { queries: { retry: false, gcTime: 0 } },
          })
        }
      >
        {element}
      </QueryClientProvider>
    </NextIntlClientProvider>,
  );
}

test("customer reviews before posting and is redirected to details", async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-15T12:00:00Z"));
  try {
    mount(<Booking userId={id} initialClinic={clinic.id} />);
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "Review your request" }),
      ).toBeEnabled(),
    );
    const choose = async (trigger: HTMLElement, name: RegExp) => {
      fireEvent.click(trigger);
      const option = await screen.findByRole("option", { name });
      fireEvent.pointerDown(option);
      fireEvent.click(option);
    };
    await choose(screen.getAllByRole("combobox")[0], /Mít · Cat/);
    await choose(screen.getAllByRole("combobox")[2], /Exam/);
    fireEvent.click(screen.getByLabelText(/^Preferred date/));
    fireEvent.click(
      await screen.findByRole("button", { name: /December 20th, 2026/ }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Review your request" }));
    fireEvent.click(await screen.findByText("Send request"));
    await waitFor(() =>
      expect(replace).toHaveBeenCalledWith(viewer.path + "/" + id),
    );
    expect(axios.post).toHaveBeenCalledExactlyOnceWith(
      "/api/appointments",
      expect.objectContaining({
        pet_id: pet.id,
        clinic_id: clinic.id,
        clinic_service_id: service.id,
        appointment_date: "2026-12-20",
      }),
    );
  } finally {
    vi.useRealTimers();
  }
});

test("list uses status from URL and links to a visit", async () => {
  mount(<Appointments area="customer" />);
  expect(await screen.findByText("Mít")).toHaveAttribute(
    "href",
    viewer.path + "/" + id,
  );
  expect(axios.get).toHaveBeenCalledWith(
    expect.stringContaining("status=PENDING"),
    expect.anything(),
  );
});

test("owner sees history and can patch only changed notes", async () => {
  mount(<VisitDetails id={id} viewer={viewer} />);
  await screen.findByText(/Reviewer ·/);
  expect(screen.queryByText("Approve request")).toBeNull();
  fireEvent.click(await screen.findByText("Edit request"));
  await screen.findByText(/Exam/);
  expect(screen.getAllByRole("combobox")[1]).toBeDisabled();
  fireEvent.change(screen.getByLabelText(/Notes/), {
    target: { value: "Bring records" },
  });
  fireEvent.click(screen.getByText("Save changes"));
  await waitFor(() =>
    expect(axios.patch).toHaveBeenCalledWith("/api/appointments/" + id, {
      notes: "Bring records",
    }),
  );
});

test.each([
  ["approve", "Approve request", "PENDING", true],
  ["reject", "Decline request", "PENDING", true],
  ["cancel", "Cancel appointment", "PENDING", false],
  ["complete", "Mark as completed", "CONFIRMED", true],
] as const)(
  "%s requires confirmation",
  async (action, label, status, staff) => {
    mount(<VisitDetails id={id} viewer={{ ...viewer, staff }} />, status);
    const trigger = await screen.findByRole("button", { name: label });
    // jsdom lacks the native dialog methods. Simulate visibility on this instance only.
    const dialog = document.querySelector("dialog")!;
    dialog.showModal = () => {
      dialog.open = true;
    };
    dialog.close = () => {
      dialog.open = false;
    };
    fireEvent.click(trigger);
    const confirm = await screen.findByRole("button", { name: "Confirm" });
    expect(axios.post).not.toHaveBeenCalled();
    if (action === "reject") {
      expect(confirm).toBeDisabled();
      fireEvent.change(screen.getByRole("textbox"), {
        target: { value: "  Closed  " },
      });
    }
    fireEvent.click(confirm);
    await waitFor(() =>
      expect(axios.post).toHaveBeenCalledWith(
        "/api/appointments/" + id + "/" + action,
        action === "reject" ? { reason: "Closed" } : undefined,
      ),
    );
  },
);
