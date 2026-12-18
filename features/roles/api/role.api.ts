import axiosClient from "@/api/axios-client";
import { RoleUpdateFormValues } from "../schemas/role.schemas";
import {
  QueryListUser,
  RoleDetailResponse,
  RoleListResponse,
  RoleUpdateResponse,
} from "../types/role.types";

const roleApi = {
  // GET /api/roles
  list: async (params: QueryListUser): Promise<RoleListResponse> => {
    const response = await axiosClient.get<RoleListResponse>("/api/roles", {
      params,
    });
    return response.data;
  },

  // GET /api/roles/{id}
  detail: async (id: string): Promise<RoleDetailResponse> => {
    const response = await axiosClient.get<RoleDetailResponse>(
      `/api/roles/${id}`
    );
    return response.data;
  },

  // PATCH /api/roles/{id}
  update: async (
    id: string,
    payload: RoleUpdateFormValues
  ): Promise<RoleUpdateResponse> => {
    const response = await axiosClient.patch<RoleUpdateResponse>(
      `/api/roles/${id}`,
      payload
    );
    return response.data;
  },
};

export default roleApi;
