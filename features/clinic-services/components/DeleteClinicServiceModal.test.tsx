import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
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
import { toast } from "@/components/ui/toast";
import messages from "@/messages/vi.json";
import { ApiError } from "@/lib/errors";
import {
  deleteClinicService,
  fetchClinicServices,
  type ClinicService,
  type ClinicServiceDetails,
} from "../api/clinic-services-api";
import { clinicServiceKeys } from "../hooks/use-clinic-services";
import { ClinicServiceList } from "./ClinicServiceList";

vi.mock("@/components/ui/toast", () => ({
  toast: { add: vi.fn() },
}));

vi.mock("../api/clinic-services-api", () => ({
  createClinicService: vi.fn(),
  deleteClinicService: vi.fn(),
  fetchClinicServiceDetails: vi.fn(),
  fetchClinicServices: vi.fn(),
  updateClinicService: vi.fn(),
}));

const deleteClinicServiceMock = vi.mocked(deleteClinicService);
const fetchClinicServicesMock = vi.mocked(fetchClinicServices);
const toastAddMock = vi.mocked(toast.add);
const clinicId = "10000000-0000-4000-8000-000000000001";
const service: ClinicService = {
  id: "20000000-0000-4000-8000-000000000001",
  clinic_id: clinicId,
  name: "Khám tổng quát",
  description: "Đánh giá sức khỏe toàn diện",
  symptoms: "Sốt, nôn",
  price: 250_000,
  duration_minutes: 30,
  is_active: true,
};
const serviceDetails: ClinicServiceDetails = {
  ...service,
  created_at: "2026-01-01T00:00:00.000Z",
  updated_at: "2026-01-02T00:00:00.000Z",
};

function tokenWithRoles(roles: string[]) {
  const bytes = new TextEncoder().encode(JSON.stringify({ roles }));
  const payload = btoa(String.fromCharCode(...bytes))
    .replace(/-/g, "+")
    .replace(/_/g, "/")
    .replace(/=/g, "");

  return `header.${payload}.signature`;
}

function renderServiceList() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  queryClient.setQueryData(
    clinicServiceKeys.detail(clinicId, service.id),
    serviceDetails,
  );

  return {
    queryClient,
    ...render(
      <NextIntlClientProvider
        locale="vi"
        messages={messages}
        timeZone="Asia/Ho_Chi_Minh"
      >
        <QueryClientProvider client={queryClient}>
          <ClinicServiceList clinicId={clinicId} />
        </QueryClientProvider>
      </NextIntlClientProvider>,
    ),
  };
}

async function openDeleteConfirmation() {
  fireEvent.click(
    await screen.findByRole("button", {
      name: messages.clinicServices.deleteModal.openButton,
    }),
  );

  return screen.findByRole("dialog");
}

function confirmDelete() {
  fireEvent.click(
    screen.getByRole("button", {
      name: messages.clinicServices.deleteModal.confirm,
    }),
  );
}

describe("DeleteClinicServiceModal", () => {
  beforeEach(() => {
    Cookies.set("accessToken", tokenWithRoles(["ADMIN"]));
    deleteClinicServiceMock.mockReset();
    fetchClinicServicesMock.mockReset();
    toastAddMock.mockReset();
    fetchClinicServicesMock.mockResolvedValue({
      items: [service],
      meta: { page: 1, limit: 10, total: 1, total_pages: 1 },
    });
  });

  afterEach(() => {
    cleanup();
    Cookies.remove("accessToken");
  });

  it("names the service and clarifies that appointment history is preserved", async () => {
    renderServiceList();

    await openDeleteConfirmation();

    expect(
      screen.getByText(
        messages.clinicServices.deleteModal.confirmation.replace(
          "{name}",
          service.name,
        ),
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(messages.clinicServices.deleteModal.historyPreserved),
    ).toBeInTheDocument();
  });

  it("closes on cancel without deleting the service", async () => {
    renderServiceList();

    await openDeleteConfirmation();
    fireEvent.click(
      screen.getByRole("button", {
        name: messages.clinicServices.deleteModal.cancel,
      }),
    );

    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
    expect(screen.getByText(service.name)).toBeInTheDocument();
    expect(deleteClinicServiceMock).not.toHaveBeenCalled();
  });

  it("removes the service from the list and detail cache on success", async () => {
    deleteClinicServiceMock.mockResolvedValue(undefined);
    fetchClinicServicesMock
      .mockResolvedValueOnce({
        items: [service],
        meta: { page: 1, limit: 10, total: 1, total_pages: 1 },
      })
      .mockResolvedValue({
        items: [],
        meta: { page: 1, limit: 10, total: 0, total_pages: 0 },
      });

    const { queryClient } = renderServiceList();
    expect(await screen.findByText(service.name)).toBeInTheDocument();
    await openDeleteConfirmation();
    confirmDelete();

    await waitFor(() => {
      expect(toastAddMock).toHaveBeenCalledWith({
        type: "success",
        title: messages.clinicServices.deleteModal.success.replace(
          "{name}",
          service.name,
        ),
      });
    });
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(screen.queryByText(service.name)).not.toBeInTheDocument();
    expect(deleteClinicServiceMock).toHaveBeenCalledWith(
      clinicId,
      service.id,
    );
    expect(
      queryClient.getQueryData(
        clinicServiceKeys.detail(clinicId, service.id),
      ),
    ).toBeUndefined();
  });

  it("prevents duplicate deletes and disables both buttons while pending", async () => {
    let resolveDelete!: () => void;
    deleteClinicServiceMock.mockReturnValue(
      new Promise((resolve) => {
        resolveDelete = resolve;
      }),
    );

    renderServiceList();
    await openDeleteConfirmation();
    const confirmButton = screen.getByRole("button", {
      name: messages.clinicServices.deleteModal.confirm,
    });
    fireEvent.click(confirmButton);
    fireEvent.click(confirmButton);

    await waitFor(() => {
      expect(deleteClinicServiceMock).toHaveBeenCalledTimes(1);
    });
    expect(
      screen.getByRole("button", {
        name: messages.clinicServices.deleteModal.deleting,
      }),
    ).toBeDisabled();
    expect(
      screen.getByRole("button", {
        name: messages.clinicServices.deleteModal.cancel,
      }),
    ).toBeDisabled();

    resolveDelete();
    await waitFor(() => {
      expect(toastAddMock).toHaveBeenCalledWith({
        type: "success",
        title: messages.clinicServices.deleteModal.success.replace(
          "{name}",
          service.name,
        ),
      });
    });
    expect(toastAddMock).toHaveBeenCalledTimes(1);
  });

  it.each([
    [400, "invalidRequest"],
    [403, "forbidden"],
    [404, "notFound"],
    [409, "scheduledAppointments"],
    [500, "error"],
  ] as const)(
    "keeps the service and shows recovery feedback for status %i",
    async (statusCode, messageKey) => {
      deleteClinicServiceMock.mockRejectedValue(
        new ApiError("Request failed", statusCode),
      );

      renderServiceList();
      await openDeleteConfirmation();
      confirmDelete();

      expect(await screen.findByRole("alert")).toHaveTextContent(
        messages.clinicServices.deleteModal[messageKey],
      );
      expect(screen.getByRole("dialog")).toBeInTheDocument();
      expect(screen.getByText(service.name)).toBeInTheDocument();
      expect(
        screen.getByRole("button", {
          name: messages.clinicServices.deleteModal.confirm,
        }),
      ).toBeEnabled();
    },
  );

  it("does not show delete controls to users without an authorized role", async () => {
    Cookies.set("accessToken", tokenWithRoles(["CUSTOMER"]));

    renderServiceList();

    expect(await screen.findByText(service.name)).toBeInTheDocument();
    expect(
      screen.queryByRole("button", {
        name: messages.clinicServices.deleteModal.openButton,
      }),
    ).not.toBeInTheDocument();
  });

  it.each(["ADMIN", "CLINIC_ADMIN"])(
    "shows delete controls to users with the %s role",
    async (role) => {
      Cookies.set("accessToken", tokenWithRoles([role]));

      renderServiceList();

      expect(
        await screen.findByRole("button", {
          name: messages.clinicServices.deleteModal.openButton,
        }),
      ).toBeInTheDocument();
    },
  );
});
