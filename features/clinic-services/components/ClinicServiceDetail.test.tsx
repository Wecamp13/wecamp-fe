import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import messages from "@/messages/vi.json";
import { ApiError } from "@/lib/errors";
import type { ClinicServiceDetails } from "../api/clinic-services-api";
import { fetchClinicServiceDetails } from "../api/clinic-services-api";
import { ClinicServiceDetail } from "./ClinicServiceDetail";

vi.mock("../api/clinic-services-api", () => ({
  fetchClinicServiceDetails: vi.fn(),
  fetchClinicServices: vi.fn(),
}));

const fetchClinicServiceDetailsMock = vi.mocked(fetchClinicServiceDetails);
const clinicId = "10000000-0000-4000-8000-000000000001";
const serviceId = "20000000-0000-4000-8000-000000000001";

const service: ClinicServiceDetails = {
  id: serviceId,
  clinic_id: clinicId,
  name: "Khám tổng quát",
  description: "Đánh giá sức khỏe toàn diện.\nTư vấn chăm sóc sau khám.",
  symptoms: "Sốt, nôn, bỏ ăn",
  price: 250_000,
  duration_minutes: 30,
  is_active: true,
  created_at: "2026-01-01T00:00:00.000Z",
  updated_at: "2026-01-02T00:00:00.000Z",
};

function renderServiceDetail(
  requestedClinicId = clinicId,
  requestedServiceId = serviceId,
  routeBase?: string,
) {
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
        <ClinicServiceDetail
          clinicId={requestedClinicId}
          serviceId={requestedServiceId}
          routeBase={routeBase}
        />
      </QueryClientProvider>
    </NextIntlClientProvider>,
  );
}

describe("ClinicServiceDetail", () => {
  beforeEach(() => {
    fetchClinicServiceDetailsMock.mockReset();
  });

  afterEach(() => {
    cleanup();
  });

  it("renders the full service description, price, duration, status, and timestamps", async () => {
    fetchClinicServiceDetailsMock.mockResolvedValue(service);

    renderServiceDetail();

    expect(
      await screen.findByRole("heading", { name: service.name }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        (_, node) => node?.textContent === service.description,
      ),
    ).toHaveClass("whitespace-pre-wrap");
    expect(
      screen.getByRole("heading", {
        name: messages.clinicServices.symptoms,
      }),
    ).toBeInTheDocument();
    expect(screen.getByText("Sốt, nôn, bỏ ăn")).toHaveClass(
      "whitespace-pre-wrap",
    );
    expect(screen.getByText(/250\.000.*₫/)).toBeInTheDocument();
    expect(screen.getByText("30 phút")).toBeInTheDocument();
    expect(screen.getByText(messages.clinicServices.active)).toBeInTheDocument();
    expect(
      screen.getByText(messages.clinicServices.createdAt),
    ).toBeInTheDocument();
    expect(
      screen.getByText(messages.clinicServices.updatedAt),
    ).toBeInTheDocument();
    expect(fetchClinicServiceDetailsMock).toHaveBeenCalledWith(
      clinicId,
      serviceId,
    );
  });

  it("shows a fallback when the service description is null", async () => {
    fetchClinicServiceDetailsMock.mockResolvedValue({
      ...service,
      description: null,
      symptoms: null,
    });

    renderServiceDetail();

    expect(
      await screen.findByText(messages.clinicServices.descriptionUnavailable),
    ).toBeInTheDocument();
    expect(
      screen.getByText(messages.clinicServices.symptomsUnavailable),
    ).toBeInTheDocument();
  });

  it("shows a loading skeleton while the detail request is pending", () => {
    fetchClinicServiceDetailsMock.mockReturnValue(new Promise(() => {}));

    renderServiceDetail();

    expect(
      screen.getByRole("status", {
        name: messages.clinicServices.detailLoading,
      }),
    ).toHaveAttribute("aria-busy", "true");
  });

  it.each([403, 404])(
    "shows the unavailable fallback and clinic-list navigation for status %i",
    async (statusCode) => {
      fetchClinicServiceDetailsMock.mockRejectedValue(
        new ApiError("Service is not available", statusCode),
      );

      renderServiceDetail();

      expect(await screen.findByRole("alert")).toHaveTextContent(
        messages.clinicServices.serviceUnavailable,
      );
      expect(
        screen.getByRole("link", {
          name: messages.clinicServices.backToServices,
        }),
      ).toHaveAttribute("href", `/admin/clinics/${clinicId}/services`);
      expect(
        screen.queryByRole("button", {
          name: messages.clinicServices.retry,
        }),
      ).not.toBeInTheDocument();
    },
  );

  it.each([400, 500, 503])(
    "shows a retryable error for status %i",
    async (statusCode) => {
      fetchClinicServiceDetailsMock.mockRejectedValue(
        new ApiError("Request failed", statusCode),
      );

      renderServiceDetail();

      expect(await screen.findByRole("alert")).toHaveTextContent(
        statusCode === 400
          ? messages.clinicServices.invalidServiceRequest
          : messages.clinicServices.detailLoadError,
      );
      expect(
        screen.getByRole("button", {
          name: messages.clinicServices.retry,
        }),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("link", {
          name: messages.clinicServices.backToServices,
        }),
      ).toHaveAttribute("href", `/admin/clinics/${clinicId}/services`);
    },
  );

  it("shows invalid-ID feedback and skips the API request for blank IDs", () => {
    renderServiceDetail(" ", serviceId);

    expect(screen.getByRole("alert")).toHaveTextContent(
      messages.clinicServices.invalidServiceRequest,
    );
    expect(fetchClinicServiceDetailsMock).not.toHaveBeenCalled();
  });

  it("uses the provided route base for back navigation", async () => {
    fetchClinicServiceDetailsMock.mockRejectedValue(
      new ApiError("Service is not available", 404),
    );

    renderServiceDetail(clinicId, serviceId, "/clinic-admin/clinics");

    expect(
      await screen.findByRole("link", {
        name: messages.clinicServices.backToServices,
      }),
    ).toHaveAttribute("href", `/clinic-admin/clinics/${clinicId}/services`);
  });
});
