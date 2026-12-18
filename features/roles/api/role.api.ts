import axiosClient from "@/api/axios-client";
import { QueryListUser, RoleListResponse } from "../types/role.types";

const roleApi = {
  getRoles: async (params: QueryListUser): Promise<RoleListResponse> => {
    const response = await axiosClient.get<RoleListResponse>("/api/roles", {
      params,
    });
    return response.data;
  },
};

export default roleApi;
