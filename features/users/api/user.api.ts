import axiosClient from "@/api/axios-client";
import {
  CreateUserResponse,
  QueryListUser,
  UserDetailResponse,
  UserListResponse,
} from "../types/user.types";
import { CreateUserFormValues } from "../schemas/user.schemas";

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

  // POST /api/users
  create: async (data: CreateUserFormValues): Promise<CreateUserResponse> => {
    const response = await axiosClient.post<CreateUserResponse>(
      "/api/users",
      data
    );
    return response.data;
  },
};

export default userApi;
