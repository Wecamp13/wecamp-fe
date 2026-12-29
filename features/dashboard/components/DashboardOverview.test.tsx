import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, describe, expect, it, vi } from "vitest";
import en from "@/messages/en.json";
import viMessages from "@/messages/vi.json";
import type { DashboardPeriod } from "../api/dashboard-api";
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

function show(locale: "en" | "vi" = "en", includePopularServices = false) {
  render(
    <NextIntlClientProvider
      locale={locale}
      messages={locale === "en" ? en : viMessages}
      timeZone="Asia/Ho_Chi_Minh"
    >
      <DashboardOverview includePopularServices={includePopularServices} />
    </NextIntlClientProvider>,
  );
}

afterEach(() => {
  cleanup();
  useDashboardMock.mockReset();
});

describe("DashboardOverview", () => {
  it("renders appointment cards, date range, trend and all status labels", () => {
    useDashboardMock.mockReturnValue(queryResult());
    show();

    expect(screen.getByRole("heading", { name: "Dashboard" })).toBeInTheDocument();
    expect(screen.getByText("Total appointments")).toBeInTheDocument();
    expect(screen.getByText("Awaiting review")).toBeInTheDocument();
    expect(screen.getByText("Confirmed", { selector: "h2" })).toBeInTheDocument();
    expect(screen.getByText("Completed", { selector: "h2" })).toBeInTheDocument();
    expect(screen.getByText("Appointment trend")).toBeInTheDocument();
    expect(screen.getByText("Recent appointments")).toBeInTheDocument();
    expect(screen.getByText("Recent medical records")).toBeInTheDocument();
    expect(screen.getByText("Mochi · Wellness check")).toBeInTheDocument();
    expect(screen.queryByText("Popular services")).not.toBeInTheDocument();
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

    fireEvent.change(screen.getByRole("combobox", { name: "Reporting period" }), {
      target: { value: "7d" satisfies DashboardPeriod },
    });

    expect(useDashboardMock).toHaveBeenLastCalledWith("7d", false);
  });

  it("renders popular services only when the route enables it", () => {
    useDashboardMock.mockReturnValue(queryResult());
    show("en", true);

    expect(useDashboardMock).toHaveBeenCalledWith("30d", true);
    expect(screen.getByText("Popular services")).toBeInTheDocument();
    expect(screen.getByText("7 bookings")).toBeInTheDocument();
  });

  it("shows independent loading states for the Dashboard widgets", () => {
    useDashboardMock.mockReturnValue(queryResult({ loading: true }));
    show();

    expect(screen.getAllByRole("status")).toHaveLength(4);
    expect(screen.getAllByText("Loading dashboard…")).toHaveLength(4);
  });

  it("keeps other widgets visible when one API fails and retries only that API", () => {
    const result = queryResult({ error: true });
    useDashboardMock.mockReturnValue(result);
    show("en", true);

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
    expect(screen.getByRole("combobox", { name: "Khoảng thời gian" })).toHaveValue("30d");
    expect(screen.getByText("Chưa có lịch hẹn gần đây.")).toBeInTheDocument();
    expect(screen.getByText("Chưa có hồ sơ khám gần đây.")).toBeInTheDocument();
  });
});
