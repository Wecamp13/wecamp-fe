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
  fetchClinicServices,
  updateClinicService,
  type ClinicService,
  type ClinicServiceDetails,
  type ClinicServicesPage,
} from "../api/clinic-services-api";
import { clinicServiceKeys } from "../hooks/use-clinic-services";
import { ClinicServiceList } from "./ClinicServiceList";
import { EditClinicServiceForm } from "./EditClinicServiceForm";

vi.mock("@/components/ui/toast", () => ({
  toast: { add: vi.fn() },
}));

vi.mock("../api/clinic-services-api", () => ({
  createClinicService: vi.fn(),
  fetchClinicServiceDetails: vi.fn(),
  fetchClinicServices: vi.fn(),
  updateClinicService: vi.fn(),
}));

const fetchClinicServicesMock = vi.mocked(fetchClinicServices);
const updateClinicServiceMock = vi.mocked(updateClinicService);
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

function renderEditForm(withList = false) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return {
    queryClient,
    ...render(
      <NextIntlClientProvider
        locale="vi"
        messages={messages}
        timeZone="Asia/Ho_Chi_Minh"
      >
        <QueryClientProvider client={queryClient}>
          <EditClinicServiceForm clinicId={clinicId} service={service} />
          {withList ? <ClinicServiceList clinicId={clinicId} /> : null}
        </QueryClientProvider>
      </NextIntlClientProvider>,
    ),
  };
}

async function openForm() {
  fireEvent.click(
    (await screen.findAllByRole("button", {
      name: messages.clinicServices.editForm.openButton,
    }))[0],
  );
  await screen.findByRole("dialog");
}

function fillUpdatedPrice() {
  fireEvent.change(
    screen.getByLabelText(messages.clinicServices.editForm.price),
    { target: { value: "300000" } },
  );
}

describe("EditClinicServiceForm", () => {
  beforeEach(() => {
    Cookies.set("accessToken", tokenWithRoles(["ADMIN"]));
    fetchClinicServicesMock.mockReset();
    updateClinicServiceMock.mockReset();
    toastAddMock.mockReset();
  });

  afterEach(() => {
    cleanup();
    Cookies.remove("accessToken");
  });

  it("prefills service values and only sends changed editable fields", async () => {
    updateClinicServiceMock.mockResolvedValue({
      ...serviceDetails,
      price: 300_000,
    });

    renderEditForm();
    await openForm();

    expect(
      screen.getByLabelText(messages.clinicServices.editForm.name),
    ).toHaveValue(service.name);
    expect(
      screen.getByLabelText(messages.clinicServices.editForm.descriptionLabel),
    ).toHaveValue(service.description);
    expect(
      screen.getByLabelText(messages.clinicServices.editForm.symptomsLabel),
    ).toHaveValue(service.symptoms);
    expect(
      screen.getByLabelText(messages.clinicServices.editForm.price),
    ).toHaveValue(service.price);
    expect(
      screen.getByLabelText(messages.clinicServices.editForm.duration),
    ).toHaveValue(service.duration_minutes);
    fillUpdatedPrice();
    fireEvent.click(
      screen.getByRole("button", {
        name: messages.clinicServices.editForm.submit,
      }),
    );

    await waitFor(() => {
      expect(updateClinicServiceMock).toHaveBeenCalledWith(
        clinicId,
        service.id,
        { price: 300_000 },
      );
    });
    await waitFor(() => {
      expect(toastAddMock).toHaveBeenCalledWith({
        type: "success",
        title: messages.clinicServices.editForm.success,
      });
    });
    expect(
      screen.queryByText(messages.clinicServices.editForm.success),
    ).not.toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("blocks invalid input and shows inline validation errors", async () => {
    renderEditForm();
    await openForm();

    fireEvent.change(
      screen.getByLabelText(messages.clinicServices.editForm.name),
      { target: { value: " " } },
    );
    fireEvent.change(
      screen.getByLabelText(messages.clinicServices.editForm.price),
      { target: { value: "-1" } },
    );
    fireEvent.change(
      screen.getByLabelText(messages.clinicServices.editForm.duration),
      { target: { value: "0" } },
    );
    fireEvent.click(
      screen.getByRole("button", {
        name: messages.clinicServices.editForm.submit,
      }),
    );

    expect(
      screen.getByText(messages.clinicServices.editForm.nameRequired),
    ).toBeInTheDocument();
    expect(
      screen.getByText(messages.clinicServices.editForm.priceInvalid),
    ).toBeInTheDocument();
    expect(
      screen.getByText(messages.clinicServices.editForm.durationInvalid),
    ).toBeInTheDocument();
    expect(updateClinicServiceMock).not.toHaveBeenCalled();
  });

  it("blocks symptoms longer than 1000 characters", async () => {
    renderEditForm();
    await openForm();
    fireEvent.change(
      screen.getByLabelText(messages.clinicServices.editForm.symptomsLabel),
      { target: { value: "a".repeat(1001) } },
    );
    fireEvent.click(
      screen.getByRole("button", {
        name: messages.clinicServices.editForm.submit,
      }),
    );

    expect(
      screen.getByText(messages.clinicServices.editForm.symptomsTooLong),
    ).toBeInTheDocument();
    expect(updateClinicServiceMock).not.toHaveBeenCalled();
  });

  it("sends trimmed symptoms when updating the relevant symptoms", async () => {
    updateClinicServiceMock.mockResolvedValue({
      ...serviceDetails,
      symptoms: "Tiêu chảy, bỏ ăn",
    });

    renderEditForm();
    await openForm();
    fireEvent.change(
      screen.getByLabelText(messages.clinicServices.editForm.symptomsLabel),
      { target: { value: "  Tiêu chảy, bỏ ăn  " } },
    );
    fireEvent.click(
      screen.getByRole("button", {
        name: messages.clinicServices.editForm.submit,
      }),
    );

    await waitFor(() => {
      expect(updateClinicServiceMock).toHaveBeenCalledWith(
        clinicId,
        service.id,
        { symptoms: "Tiêu chảy, bỏ ăn" },
      );
    });
  });

  it("sends null when clearing the description and symptoms without changing service status", async () => {
    updateClinicServiceMock.mockResolvedValue({
      ...serviceDetails,
      description: null,
      symptoms: null,
    });

    render(
      <NextIntlClientProvider
        locale="vi"
        messages={messages}
        timeZone="Asia/Ho_Chi_Minh"
      >
        <QueryClientProvider
          client={
            new QueryClient({
              defaultOptions: { queries: { retry: false } },
            })
          }
        >
          <EditClinicServiceForm clinicId={clinicId} service={service} />
        </QueryClientProvider>
      </NextIntlClientProvider>,
    );
    await openForm();

    fireEvent.change(
      screen.getByLabelText(messages.clinicServices.editForm.descriptionLabel),
      { target: { value: "" } },
    );
    fireEvent.change(
      screen.getByLabelText(messages.clinicServices.editForm.symptomsLabel),
      { target: { value: "   " } },
    );
    fireEvent.click(
      screen.getByRole("button", {
        name: messages.clinicServices.editForm.submit,
      }),
    );

    await waitFor(() => {
      expect(updateClinicServiceMock).toHaveBeenCalledWith(
        clinicId,
        service.id,
        { description: null, symptoms: null },
      );
    });
  });

  it("updates list and detail cache and immediately renders saved data", async () => {
    const updatedService: ClinicServiceDetails = {
      ...serviceDetails,
      price: 300_000,
    };
    fetchClinicServicesMock
      .mockResolvedValueOnce({
        items: [service],
        meta: { page: 1, limit: 10, total: 1, total_pages: 1 },
      })
      .mockResolvedValue({
        items: [updatedService],
        meta: { page: 1, limit: 10, total: 1, total_pages: 1 },
      });
    updateClinicServiceMock.mockResolvedValue(updatedService);

    const { queryClient } = renderEditForm(true);
    expect(await screen.findByText(/250\.000.*₫/)).toBeInTheDocument();
    await openForm();
    fillUpdatedPrice();
    fireEvent.click(
      screen.getByRole("button", {
        name: messages.clinicServices.editForm.submit,
      }),
    );

    expect(await screen.findByText(/300\.000.*₫/)).toBeInTheDocument();
    await waitFor(() => {
      expect(
        queryClient.getQueryData<ClinicServiceDetails>(
          clinicServiceKeys.detail(clinicId, service.id),
        ),
      ).toEqual(updatedService);
      const cachedPage = queryClient.getQueryData<ClinicServicesPage>(
        clinicServiceKeys.list(clinicId, 1, 10),
      );
      expect(cachedPage?.items[0]).toMatchObject({ price: 300_000 });
    });
  });

  it.each([
    [400, "invalidData"],
    [403, "forbidden"],
    [404, "notFound"],
    [500, "error"],
  ] as const)(
    "preserves edited values and shows recovery feedback for status %i",
    async (statusCode, messageKey) => {
      updateClinicServiceMock.mockRejectedValue(
        new ApiError("Request failed", statusCode),
      );

      renderEditForm();
      await openForm();
      fillUpdatedPrice();
      fireEvent.click(
        screen.getByRole("button", {
          name: messages.clinicServices.editForm.submit,
        }),
      );

      expect(await screen.findByRole("alert")).toHaveTextContent(
        messages.clinicServices.editForm[messageKey],
      );
      expect(
        screen.getByLabelText(messages.clinicServices.editForm.price),
      ).toHaveValue(300_000);
      expect(
        screen.getByRole("button", {
          name: messages.clinicServices.editForm.submit,
        }),
      ).toBeEnabled();
      expect(screen.getByRole("dialog")).toBeInTheDocument();
    },
  );

  it("hides edit controls from users without an authorized role", async () => {
    Cookies.set("accessToken", tokenWithRoles(["CUSTOMER"]));

    renderEditForm();

    await waitFor(() => {
      expect(
        screen.queryByRole("button", {
          name: messages.clinicServices.editForm.openButton,
        }),
      ).not.toBeInTheDocument();
    });
  });

  it.each(["ADMIN", "CLINIC_ADMIN"])(
    "shows edit controls to users with the %s role",
    async (role) => {
      Cookies.set("accessToken", tokenWithRoles([role]));

      renderEditForm();

      expect(
        await screen.findByRole("button", {
          name: messages.clinicServices.editForm.openButton,
        }),
      ).toBeInTheDocument();
    },
  );
});
