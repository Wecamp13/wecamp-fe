import { afterEach, describe, expect, it, vi } from "vitest";
import axiosClient from "@/api/axios-client";
import {
  getAppointmentStatistics,
  getDashboardOverview,
  getDashboardPopularServices,
  getRecentAppointments,
  getRecentMedicalRecords,
} from "./dashboard-api";

vi.mock("@/api/axios-client", () => ({ default: { get: vi.fn() } }));

const get = vi.mocked(axiosClient.get);

afterEach(() => get.mockReset());

describe("dashboard API", () => {
  it("unwraps the overview envelope and passes its period and abort signal", async () => {
    const signal = new AbortController().signal;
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
    get.mockResolvedValue({
      data: { code: 200, message: "Success", data: overview },
    });

    await expect(getDashboardOverview({ period: "30d" }, signal)).resolves.toEqual(overview);
    expect(get).toHaveBeenCalledWith("/api/dashboard/overview", {
      params: { period: "30d" },
      signal,
      skipErrorToast: true,
    });
  });

  it("unwraps appointment statistics using the selected period", async () => {
    const statistics = {
      period: "7d" as const,
      group_by: "day" as const,
      start_date: "2026-12-20",
      end_date: "2026-12-26",
      total: 1,
      by_status: {
        PENDING: 0,
        CONFIRMED: 1,
        REJECTED: 0,
        CANCELLED: 0,
        COMPLETED: 0,
      },
      series: [],
    };
    get.mockResolvedValue({
      data: { code: 200, message: "Success", data: statistics },
    });

    await expect(getAppointmentStatistics({ period: "7d" })).resolves.toEqual(statistics);
    expect(get).toHaveBeenCalledWith("/api/dashboard/appointments", {
      params: { period: "7d" },
      signal: undefined,
      skipErrorToast: true,
    });
  });

  it("sends custom date bounds without a preset period", async () => {
    const result = {
      period: "custom" as const,
      start_date: "2026-12-01",
      end_date: "2026-12-14",
      cards: {
        appointments_total: 2,
        appointments_pending: 1,
        appointments_confirmed: 0,
        appointments_completed: 1,
        appointments_rejected: 0,
        appointments_cancelled: 0,
      },
    };
    get.mockResolvedValue({
      data: { code: 200, message: "Success", data: result },
    });

    await expect(getDashboardOverview({
      from_date: "2026-12-01",
      to_date: "2026-12-14",
    })).resolves.toEqual(result);
    expect(get).toHaveBeenCalledWith("/api/dashboard/overview", {
      params: { from_date: "2026-12-01", to_date: "2026-12-14" },
      signal: undefined,
      skipErrorToast: true,
    });
  });

  it("unwraps recent appointments and passes the abort signal", async () => {
    const signal = new AbortController().signal;
    const result = { items: [{ id: "appointment-id" }] };
    get.mockResolvedValue({ data: { code: 200, message: "Success", data: result } });

    await expect(getRecentAppointments(signal)).resolves.toEqual(result);
    expect(get).toHaveBeenCalledWith("/api/dashboard/recent-appointments", {
      signal,
      skipErrorToast: true,
    });
  });

  it("unwraps recent medical records", async () => {
    const result = { items: [{ id: "record-id", pet_name: "Mochi" }] };
    get.mockResolvedValue({ data: { code: 200, message: "Success", data: result } });

    await expect(getRecentMedicalRecords()).resolves.toEqual(result);
    expect(get).toHaveBeenCalledWith("/api/dashboard/recent-medical-records", {
      signal: undefined,
      skipErrorToast: true,
    });
  });

  it("unwraps popular services for the selected period", async () => {
    const result = { period: "90d" as const, start_date: "2026-09-28", end_date: "2026-12-26", items: [] };
    get.mockResolvedValue({ data: { code: 200, message: "Success", data: result } });

    await expect(getDashboardPopularServices({ period: "90d" })).resolves.toEqual(result);
    expect(get).toHaveBeenCalledWith("/api/dashboard/popular-services", {
      params: { period: "90d" },
      signal: undefined,
      skipErrorToast: true,
    });
  });
});
