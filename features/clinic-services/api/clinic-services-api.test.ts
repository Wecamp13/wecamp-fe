import { beforeEach, describe, expect, it, vi } from "vitest";
import { fetchClinicServices } from "./clinic-services-api";

const { getMock } = vi.hoisted(() => ({ getMock: vi.fn() }));

vi.mock("@/api/axios-client", () => ({
  default: { get: getMock },
}));

describe("fetchClinicServices", () => {
  beforeEach(() => {
    getMock.mockReset();
  });

  it("requests the clinic-scoped endpoint and returns its response data", async () => {
    const clinicId = "10000000-0000-4000-8000-000000000001";
    const services = [
      {
        id: "20000000-0000-4000-8000-000000000001",
        clinic_id: clinicId,
        name: "Consultation",
        description: null,
        price: 150_000,
        duration_minutes: 30,
        is_active: true,
      },
    ];
    getMock.mockResolvedValue({
      data: { code: 200, message: "Success", data: services },
    });

    await expect(fetchClinicServices(clinicId)).resolves.toEqual(services);
    expect(getMock).toHaveBeenCalledWith(
      `/api/clinics/${clinicId}/services`,
    );
  });
});
