import {
  QueryClient,
  QueryClientProvider,
  useQuery,
} from "@tanstack/react-query";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import type { AxiosResponse } from "axios";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import axiosClient from "@/api/axios-client";
import en from "@/messages/en.json";
import { ApiError } from "@/lib/errors";
import { ClinicServiceStatusControl } from "./ClinicServiceStatusControl";
import { clinicServiceKeys } from "@/features/clinic-services/hooks/use-clinic-services";
import type {
  ApiResponse,
  ClinicServiceDetails as ClinicService,
  ClinicServicesPage,
} from "../api/clinic-services-api";

describe("ClinicServiceStatusControl", () => {
  const clinicId = "f3a8c1d2-6e47-4b91-9c05-8d2e7a4b6f10";
  const serviceId = "2d9e5b70-1c84-4a63-b7f2-6e0a9c3d5814";
  const service = (isActive: boolean): ClinicService => ({
    id: serviceId,
    clinic_id: clinicId,
    name: "Wellness check",
    description: null,
    symptoms: null,
    price: 250000,
    duration_minutes: 30,
    is_active: isActive,
    created_at: "2026-12-01T10:00:00.000Z",
    updated_at: "2026-12-17T10:00:00.000Z",
  });
  const patch = vi.spyOn(axiosClient, "patch");

  beforeEach(() => {
    patch.mockReset();
  });

  afterEach(() => {
    cleanup();
  });

  function renderControl({
    isActive = true,
    canManage = true,
  }: { isActive?: boolean; canManage?: boolean } = {}) {
    const queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false },
      },
    });
    const listQueryKey = clinicServiceKeys.list(clinicId, 1, 10);
    queryClient.setQueryData<ClinicServicesPage>(listQueryKey, {
      items: [service(isActive)],
      meta: { page: 1, limit: 10, total: 1, total_pages: 1 },
    });

    const renderTree = (status: boolean) => (
      <NextIntlClientProvider locale="en" messages={en}>
        <QueryClientProvider client={queryClient}>
          <StatusControlFromQuery
            queryKey={listQueryKey}
            fallbackIsActive={status}
            canManage={canManage}
          />
        </QueryClientProvider>
      </NextIntlClientProvider>
    );
    render(renderTree(isActive));
    return queryClient;
  }

  function StatusControlFromQuery({
    queryKey,
    fallbackIsActive,
    canManage,
  }: {
    queryKey: ReturnType<typeof clinicServiceKeys.list>;
    fallbackIsActive: boolean;
    canManage: boolean;
  }) {
    const { data } = useQuery<ClinicServicesPage>({
      queryKey,
      queryFn: () => new Promise<ClinicServicesPage>(() => {}),
      staleTime: Infinity,
    });

    return (
      <ClinicServiceStatusControl
        clinicId={clinicId}
        serviceId={serviceId}
        serviceName="Wellness check"
        isActive={data?.items[0]?.is_active ?? fallbackIsActive}
        canManage={canManage}
      />
    );
  }

  function succeedWith(isActive: boolean) {
    patch.mockResolvedValueOnce({
      data: {
        code: 200,
        message: "Success",
        data: service(isActive),
      } satisfies ApiResponse<ClinicService>,
    } as AxiosResponse<ApiResponse<ClinicService>>);
  }

  it("shows the status badge and hides controls without management permission", () => {
    renderControl({ canManage: false });

    expect(screen.getByText("Active")).toBeTruthy();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("asks for confirmation before deactivation and updates the detail cache on success", async () => {
    const queryClient = renderControl();
    succeedWith(false);
    const listQueryKey = clinicServiceKeys.list(clinicId, 1, 10);
    queryClient.setQueryData(listQueryKey, {
      items: [service(true)],
      meta: { page: 1, limit: 10, total: 1, total_pages: 1 },
    });

    fireEvent.click(screen.getByRole("button", { name: "Deactivate Wellness check" }));
    expect(screen.getByText(/Pending or confirmed appointments/)).toBeTruthy();
    expect(screen.getByText("Active")).toBeTruthy();
    expect(patch).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Deactivate service" }));

    await waitFor(() => expect(screen.getByText("Inactive")).toBeTruthy());
    expect(patch).toHaveBeenCalledWith(
      `/api/clinics/${clinicId}/services/${serviceId}/status`,
      { is_active: false },
    );
    expect(
      queryClient.getQueryData(
        clinicServiceKeys.detail(clinicId, serviceId),
      ),
    ).toEqual(service(false));
    expect(queryClient.getQueryData(listQueryKey)).toEqual({
      items: [service(false)],
      meta: { page: 1, limit: 10, total: 1, total_pages: 1 },
    });
    expect(
      queryClient.getQueryState(listQueryKey)?.isInvalidated,
    ).toBe(true);
  });

  it("syncs the action with status changes received from the query data", async () => {
    const queryClient = renderControl();
    queryClient.setQueryData<ClinicServicesPage>(
      clinicServiceKeys.list(clinicId, 1, 10),
      {
        items: [service(false)],
        meta: { page: 1, limit: 10, total: 1, total_pages: 1 },
      },
    );

    expect(
      await screen.findByRole("button", { name: "Activate Wellness check" }),
    ).toBeTruthy();
  });

  it("updates the status without waiting for list refetching", async () => {
    const queryClient = renderControl();
    const listQueryKey = clinicServiceKeys.list(clinicId, 1, 10);
    queryClient.setQueryData(listQueryKey, {
      items: [service(true)],
      meta: { page: 1, limit: 10, total: 1, total_pages: 1 },
    });
    vi.spyOn(queryClient, "invalidateQueries").mockImplementation(
      () => new Promise(() => {}),
    );
    succeedWith(false);

    fireEvent.click(screen.getByRole("button", { name: "Deactivate Wellness check" }));
    fireEvent.click(screen.getByRole("button", { name: "Deactivate service" }));

    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Activate Wellness check" })).toBeTruthy(),
    );
    expect(
      queryClient.getQueryData<{ items: ClinicService[] }>(listQueryKey)?.items[0]
        .is_active,
    ).toBe(false);
  });

  it("disables the control while the request is pending", async () => {
    let resolveRequest!: (response: AxiosResponse<ApiResponse<ClinicService>>) => void;
    patch.mockReturnValueOnce(
      new Promise((resolve) => {
        resolveRequest = resolve;
      }) as Promise<AxiosResponse<ApiResponse<ClinicService>>>,
    );
    renderControl();

    fireEvent.click(screen.getByRole("button", { name: "Deactivate Wellness check" }));
    fireEvent.click(screen.getByRole("button", { name: "Deactivate service" }));

    await waitFor(() =>
      expect(
        (screen.getByRole("button", { name: "Saving…" }) as HTMLButtonElement)
          .disabled,
      ).toBe(true),
    );

    resolveRequest({
      data: { code: 200, message: "Success", data: service(false) },
    } as AxiosResponse<ApiResponse<ClinicService>>);
    await waitFor(() => expect(screen.getByText("Inactive")).toBeTruthy());
  });

  it.each([
    [403, "You don’t have permission to change this service."],
    [404, "This service could not be found in the selected clinic."],
    [409, "This service has appointments and can’t be deactivated yet."],
    [500, "Couldn’t update the service status. Please try again."],
  ])("keeps the old status and explains HTTP %s", async (status, message) => {
    patch.mockRejectedValueOnce(new ApiError("Request failed", status));
    renderControl();

    fireEvent.click(screen.getByRole("button", { name: "Deactivate Wellness check" }));
    fireEvent.click(screen.getByRole("button", { name: "Deactivate service" }));

    expect((await screen.findByRole("alert")).textContent).toContain(message);
    expect(screen.getByText("Active")).toBeTruthy();
  });

  it("activates an inactive service without a confirmation dialog", async () => {
    succeedWith(true);
    renderControl({ isActive: false });

    fireEvent.click(screen.getByRole("button", { name: "Activate Wellness check" }));

    await waitFor(() => expect(screen.getByText("Active")).toBeTruthy());
    expect(screen.queryByText(/Pending or confirmed appointments/)).toBeNull();
  });
});
