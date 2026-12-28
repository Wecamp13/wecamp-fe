import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import Cookies from "js-cookie";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import messages from "@/messages/vi.json";
import { ApiError } from "@/lib/errors";
import type {
  ClinicService,
  ClinicServicesPage,
} from "../api/clinic-services-api";
import { fetchClinicServices } from "../api/clinic-services-api";
import { ClinicServiceList } from "./ClinicServiceList";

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
    symptoms: "Sốt, nôn",
    price: 150_000,
    duration_minutes: 30,
    is_active: true,
  },
  {
    id: "20000000-0000-4000-8000-000000000002",
    clinic_id: clinicId,
    name: "Tiêm phòng",
    description: null,
    symptoms: null,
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
    Cookies.remove("accessToken");
  });

  it("renders service details, VND prices, and durations while omitting null descriptions", async () => {
    fetchClinicServicesMock.mockResolvedValue({
      items: services,
      meta: { page: 1, limit: 10, total: 2, total_pages: 1 },
    });

    renderServiceList();

    expect(await screen.findByText("Khám tổng quát")).toBeInTheDocument();
    expect(screen.getByRole("table")).toBeInTheDocument();
    expect(
      screen.getAllByText(messages.clinicServices.active),
    ).toHaveLength(2);
    expect(screen.getByText("Kiểm tra sức khỏe ban đầu")).toBeInTheDocument();
    expect(
      screen.getByText("Triệu chứng phù hợp: Sốt, nôn"),
    ).toBeInTheDocument();
    expect(screen.getByText("Tiêm phòng")).toBeInTheDocument();
    expect(screen.getByText("30 phút")).toBeInTheDocument();
    expect(screen.getByText("15 phút")).toBeInTheDocument();
    expect(screen.getByText(/150\.000.*₫/)).toBeInTheDocument();
    expect(screen.getByText(/89\.000.*₫/)).toBeInTheDocument();
    expect(
      screen.getAllByRole("link", {
        name: messages.clinicServices.details,
      })[0],
    ).toHaveAttribute(
      "href",
      `/admin/clinics/${clinicId}/services/${services[0].id}`,
    );
    expect(screen.queryByText("null")).not.toBeInTheDocument();
    expect(fetchClinicServicesMock).toHaveBeenCalledWith(clinicId, 1, 10);
  });

  it("places the status control in Actions and keeps the badge in Status", async () => {
    const payload = btoa(JSON.stringify({ roles: ["ADMIN"] }));
    Cookies.set("accessToken", `header.${payload}.signature`);
    fetchClinicServicesMock.mockResolvedValue({
      items: services,
      meta: { page: 1, limit: 10, total: 2, total_pages: 1 },
    });

    renderServiceList();

    await screen.findByText("Khám tổng quát");
    const row = screen.getAllByRole("row")[1];
    const cells = within(row).getAllByRole("cell");

    expect(within(cells[3]).getByText(messages.clinicServices.active)).toBeInTheDocument();
    expect(within(cells[3]).queryByRole("button")).not.toBeInTheDocument();
    expect(
      within(cells[4]).getByRole("button", {
        name: messages.clinicServices.statusControl.deactivateService.replace(
          "{name}",
          services[0].name,
        ),
      }),
    ).toBeInTheDocument();
  });

  it("loads another page and provides previous/next controls", async () => {
    fetchClinicServicesMock.mockImplementation(
      async (_requestedClinicId, page): Promise<ClinicServicesPage> => ({
        items: page === 1 ? [services[0]] : [services[1]],
        meta: { page, limit: 10, total: 11, total_pages: 2 },
      }),
    );

    renderServiceList();

    expect(await screen.findByText("Khám tổng quát")).toBeInTheDocument();
    expect(screen.getByText("Trang 1/2")).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: messages.clinicServices.next }),
    );

    expect(await screen.findByText("Tiêm phòng")).toBeInTheDocument();
    expect(screen.getByText("Trang 2/2")).toBeInTheDocument();
    expect(fetchClinicServicesMock).toHaveBeenLastCalledWith(clinicId, 2, 10);
    expect(
      screen.getByRole("button", { name: messages.clinicServices.next }),
    ).toBeDisabled();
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
    fetchClinicServicesMock.mockResolvedValue({
      items: [],
      meta: { page: 1, limit: 10, total: 0, total_pages: 0 },
    });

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
