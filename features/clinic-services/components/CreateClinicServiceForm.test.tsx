import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import Cookies from "js-cookie";
import { toast } from "@/components/ui/toast";
import messages from "@/messages/vi.json";
import { ApiError } from "@/lib/errors";
import {
  createClinicService,
  fetchClinicServices,
  type ClinicServiceDetails,
} from "../api/clinic-services-api";
import { ClinicServiceList } from "./ClinicServiceList";
import { CreateClinicServiceForm } from "./CreateClinicServiceForm";

vi.mock("@/components/ui/toast", () => ({
  toast: { add: vi.fn() },
}));

vi.mock("../api/clinic-services-api", () => ({
  createClinicService: vi.fn(),
  fetchClinicServiceDetails: vi.fn(),
  fetchClinicServices: vi.fn(),
}));

const createClinicServiceMock = vi.mocked(createClinicService);
const fetchClinicServicesMock = vi.mocked(fetchClinicServices);
const toastAddMock = vi.mocked(toast.add);
const clinicId = "10000000-0000-4000-8000-000000000001";

const createdService: ClinicServiceDetails = {
  id: "20000000-0000-4000-8000-000000000001",
  clinic_id: clinicId,
  name: "Khám tổng quát",
  description: "Kiểm tra sức khỏe",
  symptoms: "Sốt, nôn",
  price: 250_000,
  duration_minutes: 30,
  is_active: true,
  created_at: "2026-01-01T00:00:00.000Z",
  updated_at: "2026-01-01T00:00:00.000Z",
};

function tokenWithRoles(roles: string[]) {
  const bytes = new TextEncoder().encode(JSON.stringify({ roles }));
  const payload = btoa(String.fromCharCode(...bytes))
    .replace(/-/g, "+")
    .replace(/_/g, "/")
    .replace(/=/g, "");

  return `header.${payload}.signature`;
}

function renderForm(withList = false) {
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
        <CreateClinicServiceForm clinicId={clinicId} />
        {withList ? <ClinicServiceList clinicId={clinicId} /> : null}
      </QueryClientProvider>
    </NextIntlClientProvider>,
  );
}

async function openForm() {
  fireEvent.click(
    await screen.findByRole("button", {
      name: messages.clinicServices.createForm.openButton,
    }),
  );
  await screen.findByRole("dialog");
}

function fillValidForm() {
  fireEvent.change(
    screen.getByLabelText(messages.clinicServices.createForm.name),
    { target: { value: "Khám tổng quát" } },
  );
  fireEvent.change(
    screen.getByLabelText(messages.clinicServices.createForm.descriptionLabel),
    { target: { value: "Kiểm tra sức khỏe" } },
  );
  fireEvent.change(
    screen.getByLabelText(messages.clinicServices.createForm.symptomsLabel),
    { target: { value: "  Sốt, nôn  " } },
  );
  fireEvent.change(
    screen.getByLabelText(messages.clinicServices.createForm.price),
    { target: { value: "250000" } },
  );
  fireEvent.change(
    screen.getByLabelText(messages.clinicServices.createForm.duration),
    { target: { value: "30" } },
  );
}

describe("CreateClinicServiceForm", () => {
  beforeEach(() => {
    Cookies.set("accessToken", tokenWithRoles(["ADMIN"]));
    createClinicServiceMock.mockReset();
    fetchClinicServicesMock.mockReset();
    toastAddMock.mockReset();
  });

  afterEach(() => {
    cleanup();
    Cookies.remove("accessToken");
  });

  it.each(["ADMIN", "CLINIC_ADMIN"])(
    "exposes the form to users with the %s role",
    async (role) => {
      Cookies.set("accessToken", tokenWithRoles([role]));

      renderForm();

      expect(
        await screen.findByRole("button", {
          name: messages.clinicServices.createForm.openButton,
        }),
      ).toBeInTheDocument();
    },
  );

  it("hides the form from users without a service manager role", async () => {
    Cookies.set("accessToken", tokenWithRoles(["CUSTOMER"]));

    renderForm();

    await waitFor(() => {
      expect(
        screen.queryByRole("button", {
          name: messages.clinicServices.createForm.openButton,
        }),
      ).not.toBeInTheDocument();
    });
  });

  it("hides the form when the access token cannot be decoded", async () => {
    Cookies.set("accessToken", "not-a-jwt");

    renderForm();

    await waitFor(() => {
      expect(
        screen.queryByRole("button", {
          name: messages.clinicServices.createForm.openButton,
        }),
      ).not.toBeInTheDocument();
    });
  });

  it("shows inline errors and does not submit invalid values", async () => {
    renderForm();
    await openForm();

    fireEvent.click(
      screen.getByRole("button", {
        name: messages.clinicServices.createForm.submit,
      }),
    );

    expect(
      screen.getByText(messages.clinicServices.createForm.nameRequired),
    ).toBeInTheDocument();
    expect(
      screen.getByText(messages.clinicServices.createForm.priceRequired),
    ).toBeInTheDocument();
    expect(
      screen.getByText(messages.clinicServices.createForm.durationInvalid),
    ).toBeInTheDocument();

    fillValidForm();
    fireEvent.change(
      screen.getByLabelText(messages.clinicServices.createForm.price),
      { target: { value: "-1" } },
    );
    fireEvent.change(
      screen.getByLabelText(messages.clinicServices.createForm.duration),
      { target: { value: "0" } },
    );
    fireEvent.click(
      screen.getByRole("button", {
        name: messages.clinicServices.createForm.submit,
      }),
    );

    expect(
      screen.getByText(messages.clinicServices.createForm.priceInvalid),
    ).toBeInTheDocument();
    expect(
      screen.getByText(messages.clinicServices.createForm.durationInvalid),
    ).toBeInTheDocument();
    expect(createClinicServiceMock).not.toHaveBeenCalled();
  });

  it("submits valid values and refreshes the clinic service list", async () => {
    createClinicServiceMock.mockResolvedValue(createdService);
    fetchClinicServicesMock.mockResolvedValue({
      items: [],
      meta: { page: 1, limit: 10, total: 0, total_pages: 0 },
    });

    renderForm(true);
    await openForm();
    fillValidForm();
    expect(
      screen.getByLabelText(messages.clinicServices.createForm.price),
    ).toHaveValue(250_000);
    expect(
      screen.getByLabelText(messages.clinicServices.createForm.duration),
    ).toHaveValue(30);
    fireEvent.click(
      screen.getByRole("button", {
        name: messages.clinicServices.createForm.submit,
      }),
    );

    await waitFor(() => {
      expect(createClinicServiceMock).toHaveBeenCalledWith(clinicId, {
        name: "Khám tổng quát",
        description: "Kiểm tra sức khỏe",
        symptoms: "Sốt, nôn",
        price: 250_000,
        duration_minutes: 30,
        is_active: true,
      });
    });
    await waitFor(() => {
      expect(toastAddMock).toHaveBeenCalledWith({
        type: "success",
        title: messages.clinicServices.createForm.success,
      });
    });
    expect(
      screen.queryByText(messages.clinicServices.createForm.success),
    ).not.toBeInTheDocument();
    await waitFor(() => {
      expect(fetchClinicServicesMock.mock.calls.length).toBeGreaterThan(1);
    });
  });

  it("blocks symptoms longer than 1000 characters", async () => {
    renderForm();
    await openForm();
    fillValidForm();
    fireEvent.change(
      screen.getByLabelText(messages.clinicServices.createForm.symptomsLabel),
      { target: { value: "a".repeat(1001) } },
    );
    fireEvent.click(
      screen.getByRole("button", {
        name: messages.clinicServices.createForm.submit,
      }),
    );

    expect(
      screen.getByText(messages.clinicServices.createForm.symptomsTooLong),
    ).toBeInTheDocument();
    expect(createClinicServiceMock).not.toHaveBeenCalled();
  });

  it("omits blank optional symptoms when creating a service", async () => {
    createClinicServiceMock.mockResolvedValue({
      ...createdService,
      symptoms: null,
    });

    renderForm();
    await openForm();
    fillValidForm();
    fireEvent.change(
      screen.getByLabelText(messages.clinicServices.createForm.symptomsLabel),
      { target: { value: "   " } },
    );
    fireEvent.click(
      screen.getByRole("button", {
        name: messages.clinicServices.createForm.submit,
      }),
    );

    await waitFor(() => {
      expect(createClinicServiceMock).toHaveBeenCalledWith(clinicId, {
        name: "Khám tổng quát",
        description: "Kiểm tra sức khỏe",
        price: 250_000,
        duration_minutes: 30,
        is_active: true,
      });
    });
  });

  it.each([
    [400, "invalidData"],
    [403, "forbidden"],
    [404, "clinicNotFound"],
    [500, "error"],
  ] as const)(
    "preserves entered values and shows recovery feedback for status %i",
    async (statusCode, messageKey) => {
      createClinicServiceMock.mockRejectedValue(
        new ApiError("Request failed", statusCode),
      );

      renderForm();
      await openForm();
      fillValidForm();
      fireEvent.click(
        screen.getByRole("button", {
          name: messages.clinicServices.createForm.submit,
        }),
      );

      expect(await screen.findByRole("alert")).toHaveTextContent(
        messages.clinicServices.createForm[messageKey],
      );
      expect(
        screen.getByLabelText(messages.clinicServices.createForm.name),
      ).toHaveValue("Khám tổng quát");
      expect(
        screen.getByLabelText(messages.clinicServices.createForm.price),
      ).toHaveValue(250_000);
      expect(
        screen.getByLabelText(messages.clinicServices.createForm.duration),
      ).toHaveValue(30);
      expect(
        screen.getByRole("button", {
          name: messages.clinicServices.createForm.submit,
        }),
      ).toBeEnabled();
    },
  );

  it("prevents duplicate submissions while the request is pending", async () => {
    let resolveCreate!: (service: ClinicServiceDetails) => void;
    createClinicServiceMock.mockReturnValue(
      new Promise((resolve) => {
        resolveCreate = resolve;
      }),
    );

    renderForm();
    await openForm();
    fillValidForm();
    const submitButton = screen.getByRole("button", {
      name: messages.clinicServices.createForm.submit,
    });
    fireEvent.click(submitButton);
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(createClinicServiceMock).toHaveBeenCalledTimes(1);
    });
    resolveCreate(createdService);
    await waitFor(() => {
      expect(toastAddMock).toHaveBeenCalledWith({
        type: "success",
        title: messages.clinicServices.createForm.success,
      });
    });
  });
});
