import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  deleteClinicService,
  fetchClinicServiceDetails,
  fetchClinicServices,
} from "./clinic-services-api";

const { deleteMock, getMock } = vi.hoisted(() => ({
  deleteMock: vi.fn(),
  getMock: vi.fn(),
}));

vi.mock("@/api/axios-client", () => ({
  default: { delete: deleteMock, get: getMock },
}));

describe("fetchClinicServices", () => {
  beforeEach(() => {
    getMock.mockReset();
  });

  it("requests the clinic-scoped endpoint and returns its response data", async () => {
    const clinicId = "10000000-0000-4000-8000-000000000001";
    const page = {
      items: [{
        id: "20000000-0000-4000-8000-000000000001",
        clinic_id: clinicId,
        name: "Consultation",
        description: null,
        symptoms: null,
        price: 150_000,
        duration_minutes: 30,
        is_active: true,
      }],
      meta: { page: 2, limit: 10, total: 11, total_pages: 2 },
    };
    getMock.mockResolvedValue({
      data: { code: 200, message: "Success", data: page },
    });

    await expect(fetchClinicServices(clinicId, 2, 10)).resolves.toEqual(page);
    expect(getMock).toHaveBeenCalledWith(
      `/api/clinics/${clinicId}/services`,
      { params: { page: 2, limit: 10 } },
    );
  });

  it("requests a clinic-scoped service detail and returns its response data", async () => {
    const clinicId = "10000000-0000-4000-8000-000000000001";
    const serviceId = "20000000-0000-4000-8000-000000000001";
    const service = {
      id: serviceId,
      clinic_id: clinicId,
      name: "Consultation",
      description: "Complete checkup details",
      symptoms: "Sốt, nôn",
      price: 150_000,
      duration_minutes: 30,
      is_active: true,
      created_at: "2026-01-01T00:00:00.000Z",
      updated_at: "2026-01-02T00:00:00.000Z",
    };
    getMock.mockResolvedValue({
      data: { code: 200, message: "Success", data: service },
    });

    await expect(
      fetchClinicServiceDetails(clinicId, serviceId),
    ).resolves.toEqual(service);
    expect(getMock).toHaveBeenCalledWith(
      `/api/clinics/${clinicId}/services/${serviceId}`,
    );
  });
});

describe("deleteClinicService", () => {
  beforeEach(() => {
    deleteMock.mockReset();
  });

  it.each([200, 204])(
    "accepts HTTP %i without requiring a response body",
    async (status) => {
      const clinicId = "10000000-0000-4000-8000-000000000001";
      const serviceId = "20000000-0000-4000-8000-000000000001";
      deleteMock.mockResolvedValue({ status, data: undefined });

      await expect(
        deleteClinicService(clinicId, serviceId),
      ).resolves.toBeUndefined();
      expect(deleteMock).toHaveBeenCalledWith(
        `/api/clinics/${clinicId}/services/${serviceId}`,
      );
    },
  );
});
