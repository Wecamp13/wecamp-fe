import axiosClient from "@/api/axios-client";
import {
  QueryListUser,
  UserDetailResponse,
  UserListResponse,
} from "../types/user.types";

const userApi = {
  // GET /api/users
  list: async (params: QueryListUser): Promise<UserListResponse> => {
    const response = await axiosClient.get<UserListResponse>("/api/users", {
      params,
    });
    return response.data;
  },

  // GET /api/users/{id}
  detail: async (id: string): Promise<UserDetailResponse> => {
    const response = await axiosClient.get<UserDetailResponse>(
      `/api/users/${id}`
    );
    return response.data;
  },
};

export default userApi;
