import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  assignClinicAdmin,
  createClinic,
  deleteClinic,
  getClinicAdmins,
  getClinicById,
  getClinics,
  getPublicClinicServices,
  removeClinicAdmin,
  updateClinic,
  updateClinicStatus,
} from "./clinic.api";
import type {
  Clinic,
  ClinicAdminListData,
  ClinicAdminListParams,
  ClinicListData,
  ClinicListParams,
  ClinicServiceListData,
  CreateClinicPayload,
  UpdateClinicPayload,
  UpdateClinicStatusPayload,
} from "../types/clinic.types";

const { getMock, postMock, patchMock, deleteMock } = vi.hoisted(() => ({
  getMock: vi.fn(),
  postMock: vi.fn(),
  patchMock: vi.fn(),
  deleteMock: vi.fn(),
}));

vi.mock("@/api/axios-client", () => ({
  default: { get: getMock, post: postMock, patch: patchMock, delete: deleteMock },
}));

const clinic: Clinic = {
  id: "10000000-0000-4000-8000-000000000001",
  name: "Sunrise Pet Clinic",
  description: "Full-service companion animal clinic",
  phone: "0901234567",
  email: "clinic@example.com",
  address: "18 Nguyen Hue, District 1",
  city: "Ho Chi Minh City",
  latitude: 10.75,
  longitude: 106.7,
  logo_url: "https://example.com/logo.png",
  is_active: true,
  created_at: "2026-01-01T00:00:00.000Z",
  updated_at: "2026-01-02T00:00:00.000Z",
};

const listData: ClinicListData = {
  items: [clinic],
  meta: { total: 1, page: 1, limit: 10, total_pages: 1 },
};

const listParams: ClinicListParams = {
  page: 1,
  limit: 10,
  name: "Sunrise",
  city: "Hue",
  sort_by: "name",
  sort_order: "ASC",
};

describe("getClinics", () => {
  beforeEach(() => {
    getMock.mockReset();
  });

  it("requests the clinic list endpoint and returns the unwrapped data", async () => {
    getMock.mockResolvedValue({
      data: { code: 200, message: "Success", data: listData },
    });

    await expect(getClinics(listParams)).resolves.toEqual(listData);
    expect(getMock).toHaveBeenCalledWith("/api/clinics", {
      params: listParams,
      signal: undefined,
      skipAuth: undefined,
    });
  });

  it("forwards limit=-1 and an explicit skipAuth option", async () => {
    const signal = new AbortController().signal;
    const params: ClinicListParams = { page: 1, limit: -1 };
    getMock.mockResolvedValue({
      data: {
        code: 200,
        message: "Success",
        data: {
          items: [clinic],
          meta: { total: 1, page: 1, limit: -1, total_pages: 1 },
        },
      },
    });

    await expect(
      getClinics(params, { skipAuth: true, signal }),
    ).resolves.toEqual({
      items: [clinic],
      meta: { total: 1, page: 1, limit: -1, total_pages: 1 },
    });
    expect(getMock).toHaveBeenCalledWith("/api/clinics", {
      params,
      signal,
      skipAuth: true,
    });
  });
});

describe("getClinicById", () => {
  beforeEach(() => {
    getMock.mockReset();
  });

  it("requests the clinic detail endpoint and returns the unwrapped clinic", async () => {
    getMock.mockResolvedValue({
      data: { code: 200, message: "Success", data: clinic },
    });

    await expect(getClinicById(clinic.id)).resolves.toEqual(clinic);
    expect(getMock).toHaveBeenCalledWith(`/api/clinics/${clinic.id}`, {
      signal: undefined,
      skipAuth: undefined,
    });
  });

  it("encodes the clinic id and forwards skipAuth", async () => {
    const encodedSourceId = "clinic/id";
    getMock.mockResolvedValue({
      data: { code: 200, message: "Success", data: clinic },
    });

    await expect(
      getClinicById(encodedSourceId, { skipAuth: true }),
    ).resolves.toEqual(clinic);
    expect(getMock).toHaveBeenCalledWith(
      `/api/clinics/${encodeURIComponent(encodedSourceId)}`,
      {
        signal: undefined,
        skipAuth: true,
      },
    );
  });
});

describe("getClinicAdmins", () => {
  beforeEach(() => {
    getMock.mockReset();
  });

  it("requests the assigned clinic admin list with page and limit", async () => {
    const params: ClinicAdminListParams = {
      page: 1,
      limit: 10,
      sort_by: "joined_at",
      sort_order: "DESC",
    };
    const admins: ClinicAdminListData = {
      items: [
        {
          user_id: "20000000-0000-4000-8000-000000000010",
          clinic_id: clinic.id,
          joined_at: "2026-01-03T00:00:00.000Z",
          email: "partner@example.com",
          full_name: "Clinic Administrator",
          phone: "0900000002",
          avatar_url: null,
        },
      ],
      meta: { total: 1, page: 1, limit: 10, total_pages: 1 },
    };
    const signal = new AbortController().signal;
    getMock.mockResolvedValue({
      data: { code: 200, message: "Success", data: admins },
    });

    await expect(getClinicAdmins(clinic.id, params, { signal })).resolves.toEqual(
      admins,
    );
    expect(getMock).toHaveBeenCalledWith(`/api/clinics/${clinic.id}/admins`, {
      params,
      signal,
    });
    expect(admins.items[0]).not.toHaveProperty("password_hash");
  });

  it("encodes the clinic id and returns an empty assignment list", async () => {
    const empty: ClinicAdminListData = {
      items: [],
      meta: { total: 0, page: 1, limit: 10, total_pages: 0 },
    };
    getMock.mockResolvedValue({
      data: { code: 200, message: "Success", data: empty },
    });

    await expect(
      getClinicAdmins("clinic/id", { page: 2, limit: 10 }),
    ).resolves.toEqual(empty);
    expect(getMock).toHaveBeenCalledWith(
      `/api/clinics/${encodeURIComponent("clinic/id")}/admins`,
      {
        params: { page: 2, limit: 10 },
        signal: undefined,
      },
    );
  });
});

describe("getPublicClinicServices", () => {
  beforeEach(() => {
    getMock.mockReset();
  });

  it("requests clinic services with skipAuth and returns the unwrapped page", async () => {
    const services: ClinicServiceListData = {
      items: [
        {
          id: "20000000-0000-4000-8000-000000000006",
          clinic_id: clinic.id,
          name: "General Check-up",
          description: "Routine health check and consultation",
          symptoms: "Sốt, nôn",
          price: 200_000,
          duration_minutes: 30,
          is_active: true,
        },
      ],
      meta: { page: 1, limit: 10, total: 1, total_pages: 1 },
    };
    const signal = new AbortController().signal;
    getMock.mockResolvedValue({
      data: { code: 200, message: "Success", data: services },
    });

    await expect(
      getPublicClinicServices(
        clinic.id,
        { page: 1, limit: 10 },
        { signal },
      ),
    ).resolves.toEqual(services);
    expect(getMock).toHaveBeenCalledWith(
      `/api/clinics/${clinic.id}/services`,
      {
        params: { page: 1, limit: 10 },
        signal,
        skipAuth: true,
      },
    );
  });

  it("encodes the clinic id on the public services request", async () => {
    const encodedSourceId = "clinic/id";
    const empty: ClinicServiceListData = {
      items: [],
      meta: { page: 1, limit: 10, total: 0, total_pages: 0 },
    };
    getMock.mockResolvedValue({
      data: { code: 200, message: "Success", data: empty },
    });

    await expect(
      getPublicClinicServices(encodedSourceId, { page: 2, limit: 10 }),
    ).resolves.toEqual(empty);
    expect(getMock).toHaveBeenCalledWith(
      `/api/clinics/${encodeURIComponent(encodedSourceId)}/services`,
      {
        params: { page: 2, limit: 10 },
        signal: undefined,
        skipAuth: true,
      },
    );
  });
});

describe("createClinic", () => {
  beforeEach(() => {
    postMock.mockReset();
  });

  it("posts the create payload to /api/clinics and returns the created clinic", async () => {
    const payload: CreateClinicPayload = {
      name: "Sunrise Pet Clinic",
      city: "Hue",
    };
    postMock.mockResolvedValue({
      data: { code: 201, message: "Created", data: clinic },
    });

    await expect(createClinic(payload)).resolves.toEqual(clinic);
    expect(postMock).toHaveBeenCalledWith("/api/clinics", payload);
  });
});

describe("updateClinic", () => {
  beforeEach(() => {
    patchMock.mockReset();
  });

  it("patches clinic profile fields and returns the updated clinic", async () => {
    const payload: UpdateClinicPayload = {
      name: "Sunrise Pet Clinic",
      description: "Updated description",
      phone: "0901234567",
      email: "clinic@example.com",
      address: "18 Nguyen Hue, District 1",
      city: "Hue",
      latitude: 16.46,
      longitude: 107.59,
      logo_url: null,
    };
    patchMock.mockResolvedValue({
      data: { code: 200, message: "Success", data: { ...clinic, city: "Hue" } },
    });

    await expect(updateClinic(clinic.id, payload)).resolves.toEqual({
      ...clinic,
      city: "Hue",
    });
    expect(patchMock).toHaveBeenCalledWith(`/api/clinics/${clinic.id}`, payload);
    expect(payload).not.toHaveProperty("is_active");
  });

  it("encodes the clinic id on the update request", async () => {
    const payload: UpdateClinicPayload = {
      name: "Sunrise Pet Clinic",
      description: null,
      phone: null,
      email: null,
      address: null,
      city: null,
      latitude: null,
      longitude: null,
      logo_url: null,
    };
    patchMock.mockResolvedValue({
      data: { code: 200, message: "Success", data: clinic },
    });

    await expect(updateClinic("clinic/id", payload)).resolves.toEqual(clinic);
    expect(patchMock).toHaveBeenCalledWith(
      `/api/clinics/${encodeURIComponent("clinic/id")}`,
      payload,
    );
  });
});

describe("updateClinicStatus", () => {
  beforeEach(() => {
    patchMock.mockReset();
  });

  it("patches clinic status and returns the updated clinic", async () => {
    const payload: UpdateClinicStatusPayload = { is_active: false };
    patchMock.mockResolvedValue({
      data: {
        code: 200,
        message: "Success",
        data: { ...clinic, is_active: false },
      },
    });

    await expect(updateClinicStatus(clinic.id, payload)).resolves.toEqual({
      ...clinic,
      is_active: false,
    });
    expect(patchMock).toHaveBeenCalledWith(
      `/api/clinics/${clinic.id}/status`,
      payload,
    );
    expect(payload).toEqual({ is_active: false });
  });

  it("encodes the clinic id on the status request", async () => {
    const payload: UpdateClinicStatusPayload = { is_active: true };
    patchMock.mockResolvedValue({
      data: { code: 200, message: "Success", data: clinic },
    });

    await expect(updateClinicStatus("clinic/id", payload)).resolves.toEqual(
      clinic,
    );
    expect(patchMock).toHaveBeenCalledWith(
      `/api/clinics/${encodeURIComponent("clinic/id")}/status`,
      payload,
    );
  });
});

describe("deleteClinic", () => {
  beforeEach(() => {
    deleteMock.mockReset();
  });

  it("deletes the clinic and returns null data", async () => {
    deleteMock.mockResolvedValue({
      data: { code: 200, message: "Success", data: null },
    });

    await expect(deleteClinic(clinic.id)).resolves.toBeNull();
    expect(deleteMock).toHaveBeenCalledWith(`/api/clinics/${clinic.id}`);
  });

  it("encodes the clinic id on the delete request", async () => {
    deleteMock.mockResolvedValue({
      data: { code: 200, message: "Success", data: null },
    });

    await expect(deleteClinic("clinic/id")).resolves.toBeNull();
    expect(deleteMock).toHaveBeenCalledWith(
      `/api/clinics/${encodeURIComponent("clinic/id")}`,
    );
  });
});

describe("assignClinicAdmin", () => {
  beforeEach(() => {
    postMock.mockReset();
  });

  it("posts the user id and returns the assignment", async () => {
    const assignment = {
      user_id: "20000000-0000-4000-8000-000000000010",
      clinic_id: clinic.id,
      joined_at: "2026-01-03T00:00:00.000Z",
      email: "partner@example.com",
      full_name: "Clinic Administrator",
      phone: null,
      avatar_url: null,
    };
    postMock.mockResolvedValue({
      data: { code: 201, message: "Success", data: assignment },
    });

    await expect(
      assignClinicAdmin(clinic.id, { user_id: assignment.user_id }),
    ).resolves.toEqual(assignment);
    expect(postMock).toHaveBeenCalledWith(
      `/api/clinics/${clinic.id}/admins`,
      { user_id: assignment.user_id },
    );
  });
});

describe("removeClinicAdmin", () => {
  beforeEach(() => {
    deleteMock.mockReset();
    deleteMock.mockResolvedValue({
      data: { code: 200, message: "Success", data: null },
    });
  });

  it("deletes one assignment without a body and returns null data", async () => {
    const userId = "20000000-0000-4000-8000-000000000010";

    await expect(removeClinicAdmin(clinic.id, userId)).resolves.toBeNull();
    expect(deleteMock).toHaveBeenCalledExactlyOnceWith(
      `/api/clinics/${clinic.id}/admins/${userId}`,
    );
  });

  it("encodes both ids on the remove request", async () => {
    await expect(removeClinicAdmin("clinic/id", "user/id")).resolves.toBeNull();
    expect(deleteMock).toHaveBeenCalledWith(
      `/api/clinics/${encodeURIComponent("clinic/id")}/admins/${encodeURIComponent("user/id")}`,
    );
  });
});
