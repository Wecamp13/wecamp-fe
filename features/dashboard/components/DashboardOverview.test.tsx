import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import en from "@/messages/en.json";
import viMessages from "@/messages/vi.json";
import type { DashboardRange } from "../api/dashboard-api";
import { useDashboard } from "../hooks/use-dashboard";
import { DashboardOverview } from "./DashboardOverview";

vi.mock("../hooks/use-dashboard", () => ({ useDashboard: vi.fn() }));

const useDashboardMock = vi.mocked(useDashboard);

const overview = {
  period: "30d" as const,
  start_date: "2026-11-27",
  end_date: "2026-12-26",
  cards: {
    appointments_total: 20,
    appointments_pending: 2,
    appointments_confirmed: 3,
    appointments_completed: 6,
    appointments_rejected: 4,
    appointments_cancelled: 5,
  },
};

const statistics = {
  period: "30d" as const,
  group_by: "week" as const,
  start_date: "2026-11-27",
  end_date: "2026-12-26",
  total: 20,
  by_status: {
    PENDING: 2,
    CONFIRMED: 3,
    REJECTED: 4,
    CANCELLED: 5,
    COMPLETED: 6,
  },
  series: [
    {
      period_start: "2026-11-23",
      total: 8,
      by_status: {
        PENDING: 2,
        CONFIRMED: 2,
        REJECTED: 1,
        CANCELLED: 1,
        COMPLETED: 2,
      },
    },
    {
      period_start: "2026-11-30",
      total: 12,
      by_status: {
        PENDING: 0,
        CONFIRMED: 1,
        REJECTED: 3,
        CANCELLED: 4,
        COMPLETED: 4,
      },
    },
  ],
};

function queryResult(options?: {
  loading?: boolean;
  error?: boolean;
  empty?: boolean;
}) {
  const empty = options?.empty ?? false;
  const overviewRefetch = vi.fn();
  const appointmentsRefetch = vi.fn();
  const recentAppointmentsRefetch = vi.fn();
  const recentMedicalRecordsRefetch = vi.fn();
  const popularServicesRefetch = vi.fn();
  return {
    overview: {
      data: empty ? { ...overview, cards: {
        appointments_total: 0,
        appointments_pending: 0,
        appointments_confirmed: 0,
        appointments_completed: 0,
        appointments_rejected: 0,
        appointments_cancelled: 0,
      } } : overview,
      isPending: options?.loading ?? false,
      isError: options?.error ?? false,
      isFetching: false,
      refetch: overviewRefetch,
    },
    appointments: {
      data: empty ? { ...statistics, total: 0, series: [] } : statistics,
      isPending: options?.loading ?? false,
      isError: false,
      isFetching: false,
      refetch: appointmentsRefetch,
    },
    recentAppointments: {
      data: { items: empty ? [] : [{
        id: "appointment-id",
        appointment_date: "2026-12-28",
        status: "PENDING" as const,
        service_name: "Wellness check",
        pet: { id: "pet-id", name: "Mochi" },
        clinic: { id: "clinic-id", name: "PetCare Clinic" },
        created_at: "2026-12-26T10:00:00.000Z",
      }] },
      isPending: options?.loading ?? false,
      isError: false,
      isFetching: false,
      refetch: recentAppointmentsRefetch,
    },
    recentMedicalRecords: {
      data: { items: empty ? [] : [{
        id: "record-id",
        appointment_id: "appointment-id",
        pet_id: "pet-id",
        pet_name: "Mochi",
        clinic_id: "clinic-id",
        clinic_name: "PetCare Clinic",
        appointment_date: "2026-12-24",
        examined_at: "2026-12-25T10:15:00.000Z",
      }] },
      isPending: options?.loading ?? false,
      isError: false,
      isFetching: false,
      refetch: recentMedicalRecordsRefetch,
    },
    popularServices: {
      data: { period: "30d" as const, start_date: "2026-11-27", end_date: "2026-12-26", items: empty ? [] : [{
        clinic_service_id: "service-id",
        clinic_id: "clinic-id",
        clinic_name: "PetCare Clinic",
        service_name: "Wellness check",
        appointment_count: 7,
      }] },
      isPending: options?.loading ?? false,
      isError: false,
      isFetching: false,
      refetch: popularServicesRefetch,
    },
  } as unknown as ReturnType<typeof useDashboard>;
}

function show(locale: "en" | "vi" = "en", scope: "system" | "assignedClinics" = "system") {
  render(
    <NextIntlClientProvider
      locale={locale}
      messages={locale === "en" ? en : viMessages}
      timeZone="Asia/Ho_Chi_Minh"
    >
      <DashboardOverview scope={scope} />
    </NextIntlClientProvider>,
  );
}

beforeEach(() => {
  vi.stubGlobal("matchMedia", () => ({
    matches: false,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  useDashboardMock.mockReset();
});

function freezeDate() {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-15T12:00:00Z"));
}

describe("DashboardOverview", () => {
  it("renders appointment cards, date range, trend and all status labels", () => {
    useDashboardMock.mockReturnValue(queryResult());
    show();

    expect(screen.getByRole("heading", { name: "Dashboard" })).toBeInTheDocument();
    expect(screen.getByText("Total appointments")).toBeInTheDocument();
    expect(screen.getByText("Awaiting review")).toBeInTheDocument();
    expect(screen.getByText("Confirmed", { selector: "h2" })).toBeInTheDocument();
    expect(screen.getByText("Completed", { selector: "h2" })).toBeInTheDocument();
    expect(screen.getByText("Rejected", { selector: "h2" })).toBeInTheDocument();
    expect(screen.getByText("Cancelled", { selector: "h2" })).toBeInTheDocument();
    expect(screen.getByText("Appointment trend")).toBeInTheDocument();
    expect(screen.getByText("Recently created appointments")).toBeInTheDocument();
    expect(screen.getByText("Recent medical records")).toBeInTheDocument();
    expect(screen.getByText("Mochi · Wellness check")).toBeInTheDocument();
    expect(screen.getByText("Popular services")).toBeInTheDocument();
    expect(screen.getByText("Grouped by week")).toBeInTheDocument();
    const legend = screen.getByRole("list", { name: "Appointment status legend" });
    expect(within(legend).getByText("Pending")).toBeInTheDocument();
    expect(within(legend).getByText("Rejected")).toBeInTheDocument();
    expect(within(legend).getByText("Cancelled")).toBeInTheDocument();
    expect(screen.getByRole("listitem", { name: /12 appointments on/ })).toBeInTheDocument();
  });

  it("requests the selected period", () => {
    useDashboardMock.mockReturnValue(queryResult());
    show();

    fireEvent.click(screen.getByRole("button", { name: "Last 7 days" }));

    expect(useDashboardMock).toHaveBeenLastCalledWith({ period: "7d" }, true);
  });

  it("renders popular services for the internal dashboard", () => {
    useDashboardMock.mockReturnValue(queryResult());
    show();

    expect(useDashboardMock).toHaveBeenCalledWith({ period: "30d" }, true);
    expect(screen.getByText("Popular services")).toBeInTheDocument();
    expect(screen.getByText("7 bookings")).toBeInTheDocument();
  });

  it("explains that Clinic Admin sees assigned clinics", () => {
    useDashboardMock.mockReturnValue(queryResult());
    show("en", "assignedClinics");

    expect(screen.getByText("Assigned clinics")).toBeInTheDocument();
    expect(screen.getByText("Monitor appointment activity across clinics assigned to you.")).toBeInTheDocument();
  });

  it("applies custom dates as an alternative to a preset", async () => {
    freezeDate();
    useDashboardMock.mockReturnValue(queryResult());
    show();

    fireEvent.click(screen.getByRole("button", { name: "Custom range" }));
    fireEvent.click(
      await screen.findByRole("button", { name: /December 1st, 2026/ }),
    );
    fireEvent.click(
      screen.getByRole("button", { name: /December 14th, 2026/ }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Apply date range" }));

    expect(useDashboardMock).toHaveBeenLastCalledWith(
      { from_date: "2026-12-01", to_date: "2026-12-14" } satisfies DashboardRange,
      true,
    );
  });

  it("rejects custom ranges longer than 90 days in the UI", async () => {
    freezeDate();
    useDashboardMock.mockReturnValue(queryResult());
    show();

    fireEvent.click(screen.getByRole("button", { name: "Custom range" }));
    fireEvent.click(
      await screen.findByRole("button", { name: /December 1st, 2026/ }),
    );

    expect(screen.getByText(/up to 90 days/)).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Apply date range" }),
    ).toBeDisabled();
    const next = screen.getByRole("button", { name: "Go to the Next Month" });
    fireEvent.click(next);
    fireEvent.click(next);
    fireEvent.click(next);
    expect(
      await screen.findByRole("button", { name: /March 1st, 2027/ }),
    ).toBeDisabled();
  });

  it("shows independent loading states for the Dashboard widgets", () => {
    useDashboardMock.mockReturnValue(queryResult({ loading: true }));
    show();

    expect(screen.getAllByRole("status")).toHaveLength(5);
    expect(screen.getAllByText("Loading dashboard…")).toHaveLength(5);
  });

  it("keeps other widgets visible when one API fails and retries only that API", () => {
    const result = queryResult({ error: true });
    useDashboardMock.mockReturnValue(result);
    show();

    fireEvent.click(screen.getByRole("button", { name: "Try again" }));

    expect(screen.getByRole("alert")).toHaveTextContent("couldn’t load");
    expect(screen.getByText("Appointment trend")).toBeInTheDocument();
    expect(screen.getByText("Mochi · Wellness check")).toBeInTheDocument();
    expect(screen.getByText("Popular services")).toBeInTheDocument();
    expect(result.overview.refetch).toHaveBeenCalledOnce();
    expect(result.appointments.refetch).not.toHaveBeenCalled();
    expect(result.recentAppointments.refetch).not.toHaveBeenCalled();
    expect(result.recentMedicalRecords.refetch).not.toHaveBeenCalled();
    expect(result.popularServices.refetch).not.toHaveBeenCalled();
  });

  it("shows the empty state and Vietnamese labels", () => {
    useDashboardMock.mockReturnValue(queryResult({ empty: true }));
    show("vi");

    expect(screen.getByRole("heading", { name: "Bảng điều khiển" })).toBeInTheDocument();
    expect(screen.getByText("Không có lịch hẹn trong khoảng thời gian này.")).toBeInTheDocument();
    const period = screen.getByRole("group", { name: "Khoảng thời gian" });
    expect(
      within(period).getByRole("button", { name: "30 ngày gần nhất" }),
    ).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText("Chưa có lịch hẹn gần đây.")).toBeInTheDocument();
    expect(screen.getByText("Chưa có hồ sơ khám gần đây.")).toBeInTheDocument();
  });
});
