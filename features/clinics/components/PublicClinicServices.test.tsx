import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, describe, expect, it, vi } from "vitest";

import axiosClient from "@/api/axios-client";
import { ApiError } from "@/lib/errors";
import en from "@/messages/en.json";
import viMessages from "@/messages/vi.json";

import { PUBLIC_CLINIC_SERVICES_PAGE_SIZE } from "../constants/clinic-services";
import type {
  ClinicService,
  ClinicServiceListData,
} from "../types/clinic.types";
import { PublicClinicServices } from "./PublicClinicServices";

vi.mock("@/api/axios-client", () => ({
  default: { get: vi.fn() },
}));

const get = vi.mocked(axiosClient.get);
const clinicId = "f3a8c1d2-6e47-4b91-9c05-8d2e7a4b6f10";

const services: ClinicService[] = [
  {
    id: "20000000-0000-4000-8000-000000000006",
    clinic_id: clinicId,
    name: "General Check-up",
    description: "Routine health check and consultation",
    symptoms: "Sốt, nôn, tiêu chảy",
    price: 200_000,
    duration_minutes: 30,
    is_active: true,
  },
  {
    id: "20000000-0000-4000-8000-000000000007",
    clinic_id: clinicId,
    name: "Vaccination",
    description: null,
    symptoms: null,
    price: 350_000,
    duration_minutes: 20,
    is_active: true,
  },
];

function pageData(
  items: ClinicService[],
  meta: ClinicServiceListData["meta"] = {
    page: 1,
    limit: PUBLIC_CLINIC_SERVICES_PAGE_SIZE,
    total: items.length,
    total_pages: items.length ? 1 : 0,
  },
): ClinicServiceListData {
  return { items, meta };
}

function servicesResponse(data: ClinicServiceListData) {
  return { data: { code: 200, message: "Success", data } };
}

function publicServicesRequest(page: number) {
  return [
    `/api/clinics/${clinicId}/services`,
    {
      params: { page, limit: PUBLIC_CLINIC_SERVICES_PAGE_SIZE },
      signal: expect.any(AbortSignal),
      skipAuth: true,
    },
  ] as const;
}

function show(locale: "en" | "vi" = "vi", requestedClinicId = clinicId) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  render(
    <NextIntlClientProvider
      locale={locale}
      messages={locale === "en" ? en : viMessages}
      timeZone="Asia/Ho_Chi_Minh"
    >
      <QueryClientProvider client={client}>
        <PublicClinicServices clinicId={requestedClinicId} />
      </QueryClientProvider>
    </NextIntlClientProvider>,
  );
}

afterEach(() => {
  cleanup();
  get.mockReset();
});

describe("PublicClinicServices", () => {
  it("requests the route clinic id with page, limit, and skipAuth, then renders API fields", async () => {
    get.mockResolvedValue(servicesResponse(pageData(services)));
    show();

    expect(
      await screen.findByRole("heading", { name: "General Check-up" }),
    ).toBeInTheDocument();
    expect(get).toHaveBeenCalledWith(...publicServicesRequest(1));
    expect(
      screen.getByText("Routine health check and consultation"),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        viMessages.clinics.details.services.symptomsLabel,
      ),
    ).toBeInTheDocument();
    expect(screen.getByText("Sốt, nôn, tiêu chảy")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Vaccination" })).toBeInTheDocument();
    expect(screen.getByText("200.000 ₫")).toBeInTheDocument();
    expect(screen.getByText("350.000 ₫")).toBeInTheDocument();
    expect(screen.getByText("30 phút")).toBeInTheDocument();
    expect(screen.getByText("20 phút")).toBeInTheDocument();
    expect(screen.queryByText("null")).not.toBeInTheDocument();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /xóa|delete|sửa|edit/i }),
    ).not.toBeInTheDocument();
  });

  it("shows a loading state before services arrive", () => {
    get.mockReturnValue(new Promise(() => {}));
    show("en");

    expect(screen.getByText("Loading clinic services…")).toBeInTheDocument();
    expect(
      screen.queryByText("This clinic has no services available yet."),
    ).not.toBeInTheDocument();
  });

  it("shows an empty state when the clinic has no public services", async () => {
    get.mockResolvedValue(servicesResponse(pageData([])));
    show();

    expect(
      await screen.findByText("Phòng khám này hiện chưa có dịch vụ."),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Các dịch vụ đang hoạt động sẽ hiện ở đây khi phòng khám công bố.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.queryByText("Không thể tải dịch vụ của phòng khám. Vui lòng thử lại."),
    ).not.toBeInTheDocument();
  });

  it("shows an error state that is distinct from empty and retries", async () => {
    get.mockRejectedValue(new ApiError("Unavailable", 500));
    show("en");

    expect(
      await screen.findByRole("alert", {}, { timeout: 3000 }),
    ).toHaveTextContent(
      "We couldn’t load this clinic’s services. Please try again.",
    );
    expect(
      screen.queryByText("This clinic has no services available yet."),
    ).not.toBeInTheDocument();

    get.mockResolvedValue(servicesResponse(pageData(services)));
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));

    expect(
      await screen.findByRole("heading", { name: "General Check-up" }),
    ).toBeInTheDocument();
    expect(get).toHaveBeenLastCalledWith(...publicServicesRequest(1));
  });

  it("paginates when the API returns more than one page", async () => {
    get
      .mockResolvedValueOnce(
        servicesResponse(
          pageData(services, {
            page: 1,
            limit: PUBLIC_CLINIC_SERVICES_PAGE_SIZE,
            total: 11,
            total_pages: 2,
          }),
        ),
      )
      .mockResolvedValueOnce(
        servicesResponse(
          pageData(
            [
              {
                ...services[0],
                id: "20000000-0000-4000-8000-000000000010",
                name: "Surgery consult",
              },
            ],
            {
              page: 2,
              limit: PUBLIC_CLINIC_SERVICES_PAGE_SIZE,
              total: 11,
              total_pages: 2,
            },
          ),
        ),
      );
    show("en");

    expect(
      await screen.findByRole("heading", { name: "General Check-up" }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Next page" }));

    expect(
      await screen.findByRole("heading", { name: "Surgery consult" }),
    ).toBeInTheDocument();
    expect(get).toHaveBeenLastCalledWith(...publicServicesRequest(2));
  });
});
