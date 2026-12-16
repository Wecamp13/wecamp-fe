import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import messages from "@/messages/vi.json";
import { ApiError } from "@/lib/errors";
import type { ClinicService } from "../api/clinic-services-api";
import { fetchClinicServices } from "../api/clinic-services-api";
import { ClinicServiceList } from "./clinic-service-list";

vi.mock("../api/clinic-services-api", () => ({
  fetchClinicServices: vi.fn(),
}));

const fetchClinicServicesMock = vi.mocked(fetchClinicServices);
const clinicId = "10000000-0000-4000-8000-000000000001";

const services: ClinicService[] = [
  {
    id: "20000000-0000-4000-8000-000000000001",
    clinic_id: clinicId,
    name: "Khám tổng quát",
    description: "Kiểm tra sức khỏe ban đầu",
    price: 150_000,
    duration_minutes: 30,
    is_active: true,
  },
  {
    id: "20000000-0000-4000-8000-000000000002",
    clinic_id: clinicId,
    name: "Tiêm phòng",
    description: null,
    price: 89_000,
    duration_minutes: 15,
    is_active: true,
  },
];

function renderServiceList(requestedClinicId = clinicId) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <NextIntlClientProvider
      locale="vi"
      messages={messages}
      timeZone="Asia/Ho_Chi_Minh"
    >
      <QueryClientProvider client={queryClient}>
        <ClinicServiceList clinicId={requestedClinicId} />
      </QueryClientProvider>
    </NextIntlClientProvider>,
  );
}

describe("ClinicServiceList", () => {
  beforeEach(() => {
    fetchClinicServicesMock.mockReset();
  });

  afterEach(() => {
    cleanup();
  });

  it("renders service details, VND prices, and durations while omitting null descriptions", async () => {
    fetchClinicServicesMock.mockResolvedValue(services);

    renderServiceList();

    expect(await screen.findByText("Khám tổng quát")).toBeInTheDocument();
    expect(screen.getByText("Kiểm tra sức khỏe ban đầu")).toBeInTheDocument();
    expect(screen.getByText("Tiêm phòng")).toBeInTheDocument();
    expect(screen.getByText("30 phút")).toBeInTheDocument();
    expect(screen.getByText("15 phút")).toBeInTheDocument();
    expect(screen.getByText(/150\.000.*₫/)).toBeInTheDocument();
    expect(screen.getByText(/89\.000.*₫/)).toBeInTheDocument();
    expect(screen.queryByText("null")).not.toBeInTheDocument();
    expect(fetchClinicServicesMock).toHaveBeenCalledWith(clinicId);
  });

  it("shows a loading skeleton while the request is pending", () => {
    fetchClinicServicesMock.mockReturnValue(new Promise(() => {}));

    renderServiceList();

    expect(
      screen.getByRole("status", {
        name: messages.clinicServices.loading,
      }),
    ).toHaveAttribute("aria-busy", "true");
  });

  it("shows an empty state for an empty service list", async () => {
    fetchClinicServicesMock.mockResolvedValue([]);

    renderServiceList();

    expect(await screen.findByText(messages.clinicServices.empty)).toBeInTheDocument();
  });

  it.each([400, 404])(
    "shows a clinic-specific message for API status %i",
    async (statusCode) => {
      fetchClinicServicesMock.mockRejectedValue(
        new ApiError("Clinic is not available", statusCode),
      );

      renderServiceList();

      expect(await screen.findByRole("alert")).toHaveTextContent(
        messages.clinicServices.invalidClinic,
      );
    },
  );

  it.each([500, 503])(
    "shows a general message for server and network status %i",
    async (statusCode) => {
      fetchClinicServicesMock.mockRejectedValue(
        new ApiError("Request failed", statusCode),
      );

      renderServiceList();

      expect(await screen.findByRole("alert")).toHaveTextContent(
        messages.clinicServices.loadError,
      );
    },
  );

  it("shows an invalid-clinic message without requesting services for a blank ID", () => {
    renderServiceList(" ");

    expect(screen.getByRole("alert")).toHaveTextContent(
      messages.clinicServices.invalidClinic,
    );
    expect(fetchClinicServicesMock).not.toHaveBeenCalled();
  });
});
