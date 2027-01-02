import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { Activity } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import axiosClient from "@/api/axios-client";
import type {
  UserProfile,
  UserRole,
} from "@/features/profile/types/profile-user.types";
import { ApiError } from "@/lib/errors";
import en from "@/messages/en.json";
import { useAuthStore } from "@/stores/use-auth-store";

import ClinicServicePage from "./ClinicServicePage";

const { replace, search } = vi.hoisted(() => ({
  replace: vi.fn(),
  search: { value: "" },
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace }),
  useSearchParams: () => new URLSearchParams(search.value),
}));
vi.mock("@/api/axios-client", () => ({
  default: { get: vi.fn(), post: vi.fn() },
}));

const get = vi.mocked(axiosClient.get);
const post = vi.mocked(axiosClient.post);

const clinic = {
  id: "10000000-0000-4000-8000-000000000001",
  name: "Sunrise Pet Clinic",
  address: "18 Nguyen Hue, District 1",
  city: "Ho Chi Minh City",
  phone: "0901234567",
  logo_url: null,
};
const service = {
  id: "20000000-0000-4000-8000-000000000007",
  clinic_id: clinic.id,
  name: "Vaccination",
  description: "Routine vaccination for dogs and cats",
  symptoms: "Rabies prevention, DHPP",
  price: 350000,
  duration_minutes: 20,
  is_active: true,
};
const pet = {
  id: "30000000-0000-4000-8000-000000000001",
  name: "Milo",
  species: "Dog",
  breed: null,
  gender: null,
  date_of_birth: null,
  weight: null,
  color: null,
  notes: null,
  avatar_url: null,
};
const returnPath = `/clinics/${clinic.id}/services/${service.id}`;
const appointmentId = "40000000-0000-4000-8000-000000000001";

function show({
  roles,
  pets = [pet],
  serviceError,
}: {
  roles?: UserRole[];
  pets?: unknown[];
  serviceError?: Error;
} = {}) {
  if (roles) {
    useAuthStore
      .getState()
      .setAuthenticated({ id: "user-1" } as UserProfile, roles);
  } else {
    useAuthStore.getState().setUnauthenticated();
  }
  get.mockImplementation(async (url) => {
    if (String(url).includes("/services/") && serviceError) throw serviceError;
    const data = String(url).includes("/services/")
      ? service
      : url === "/api/pets"
        ? {
            items: pets,
            meta: { page: 1, limit: 100, total: pets.length, total_pages: 1 },
          }
        : clinic;
    return { data: { code: 200, message: "Success", data } };
  });
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  // Next.js hides a visited page like this instead of unmounting it.
  const view = (mode: "visible" | "hidden") => (
    <NextIntlClientProvider
      locale="en"
      messages={en}
      timeZone="Asia/Ho_Chi_Minh"
    >
      <QueryClientProvider client={client}>
        <Activity mode={mode}>
          <ClinicServicePage clinicId={clinic.id} serviceId={service.id} />
        </Activity>
      </QueryClientProvider>
    </NextIntlClientProvider>
  );
  const { rerender } = render(view("visible"));
  return {
    leaveAndReturn() {
      rerender(view("hidden"));
      rerender(view("visible"));
    },
  };
}

async function fillAndReview() {
  fireEvent.click(await screen.findByRole("combobox"));
  const option = await screen.findByRole("option", { name: /Milo · Dog/ });
  fireEvent.pointerDown(option);
  fireEvent.click(option);
  fireEvent.click(screen.getByLabelText(/^Preferred date/));
  fireEvent.click(
    await screen.findByRole("button", { name: /December 20th, 2026/ }),
  );
  fireEvent.click(screen.getByRole("button", { name: "Review your request" }));
  return screen.findByRole("button", { name: "Send request" });
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-15T12:00:00Z"));
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.resetAllMocks();
  search.value = "";
});

describe("ClinicServicePage", () => {
  it("shows the service to a guest and sends them to register", async () => {
    show();

    expect(
      await screen.findByRole("heading", { level: 1, name: service.name }),
    ).toBeInTheDocument();
    expect(screen.getByText(service.description)).toBeInTheDocument();
    expect(screen.getByText("DHPP")).toBeInTheDocument();
    expect(screen.getByText("20 minutes")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Request a visit" }),
    ).toHaveAttribute(
      "href",
      `/register?next=${encodeURIComponent(returnPath)}`,
    );
    expect(screen.queryByLabelText("Pet")).not.toBeInTheDocument();
    expect(get).toHaveBeenCalledWith(
      `/api/clinics/${clinic.id}/services/${service.id}`,
      { signal: expect.any(AbortSignal), skipAuth: true },
    );
  });

  it("saves a customer request as an appointment for this service", async () => {
    post.mockResolvedValue({
      data: {
        data: {
          id: appointmentId,
          status: "PENDING",
          appointment_date: "2026-12-20",
          service_name_snapshot: service.name,
        },
      },
    });
    const page = show({ roles: ["CUSTOMER"] });

    const send = await fillAndReview();
    expect(post).not.toHaveBeenCalled();
    fireEvent.click(send);

    await waitFor(() =>
      expect(replace).toHaveBeenCalledWith(
        `/customer/appointments/${appointmentId}`,
      ),
    );
    expect(post).toHaveBeenCalledExactlyOnceWith(
      "/api/appointments",
      expect.objectContaining({
        pet_id: pet.id,
        clinic_id: clinic.id,
        clinic_service_id: service.id,
        appointment_date: "2026-12-20",
      }),
    );
    // The clinic and service are fixed, so their lists are not needed.
    expect(get.mock.calls.map(([url]) => url)).not.toContain("/api/clinics");

    page.leaveAndReturn();
    expect(await screen.findByLabelText(/^Preferred date/)).toHaveTextContent(
      "Preferred date",
    );
  });

  it.each([
    [409, /already has a request at this clinic/],
    [422, /service or clinic is unavailable/],
  ])("explains a %i answer and keeps the form", async (status, text) => {
    post.mockRejectedValue(new ApiError("Refused", status));
    show({ roles: ["CUSTOMER"] });

    fireEvent.click(await fillAndReview());

    expect(await screen.findByText(text)).toBeInTheDocument();
    expect(screen.getByLabelText(/^Preferred date/)).toHaveTextContent(
      "20/12/2026",
    );
    expect(replace).not.toHaveBeenCalled();
  });

  it("asks for a pet and a date when they are missing", async () => {
    show({ roles: ["CUSTOMER"] });

    fireEvent.click(
      await screen.findByRole("button", { name: "Review your request" }),
    );

    expect(
      await screen.findByText("Choose a pet and a date from today onward."),
    ).toBeInTheDocument();
  });

  it("selects the pet that was just added", async () => {
    search.value = `pet=${pet.id}`;
    show({ roles: ["CUSTOMER"] });

    await waitFor(() => expect(screen.getByLabelText("Pet")).toHaveValue(pet.id));
  });

  it("ignores a pet that is not theirs", async () => {
    search.value = "pet=30000000-0000-4000-8000-0000000000ff";
    show({ roles: ["CUSTOMER"] });

    expect(await screen.findByLabelText("Pet")).toHaveValue("");
  });

  it("asks a customer without pets to add one first", async () => {
    show({ roles: ["CUSTOMER"], pets: [] });

    expect(
      await screen.findByRole("link", { name: "Add a pet before booking" }),
    ).toHaveAttribute(
      "href",
      `/customer/pets/new?next=${encodeURIComponent(returnPath)}`,
    );
    expect(screen.queryByLabelText(/^Preferred date/)).not.toBeInTheDocument();
  });

  it.each([[["ADMIN"]], [["CLINIC_ADMIN"]], [["CUSTOMER", "ADMIN"]]] as [
    UserRole[],
  ][])("does not let %j request a visit", async (roles) => {
    show({ roles });

    expect(
      await screen.findByText("Please use a pet owner account."),
    ).toBeInTheDocument();
    expect(screen.queryByLabelText("Pet")).not.toBeInTheDocument();
  });

  it("links back to the clinic when the service is gone", async () => {
    show({ serviceError: new ApiError("Not found", 404) });

    expect(
      await screen.findByText("This service is not available."),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "View other services at this clinic" }),
    ).toHaveAttribute("href", `/clinics/${clinic.id}#services`);
  });

  it("can retry after a failed load", async () => {
    show({ serviceError: new ApiError("Unprocessable", 422) });

    expect(
      await screen.findByRole("button", { name: "Try again" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("We couldn’t load this service. Please try again."),
    ).toBeInTheDocument();
  });
});
