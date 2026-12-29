import axiosClient from "@/api/axios-client";
import {
  ChangeUserStatusFormValues,
  CreateUserFormValues,
  UpdateUserFormValues,
} from "../schemas/user.schemas";
import {
  ChangeUserStatusResponse,
  CreateUserResponse,
  DeleteUserResponse,
  QueryListUser,
  UpdateUserResponse,
  UserDetailResponse,
  UserListResponse,
} from "../types/user.types";

const userApi = {
  // GET /api/users
  list: async (
    params: QueryListUser,
    options?: { signal?: AbortSignal; skipErrorToast?: boolean }
  ): Promise<UserListResponse> => {
    const response = await axiosClient.get<UserListResponse>("/api/users", {
      ...options,
      params,
    });
    return response.data;
  },

  // GET /api/users/{id}
  detail: async (
    id: string,
    options?: { skipErrorToast?: boolean }
  ): Promise<UserDetailResponse> => {
    const response = await axiosClient.get<UserDetailResponse>(
      `/api/users/${id}`,
      options
    );
    return response.data;
  },

  // POST /api/users
  create: async (
    payload: CreateUserFormValues
  ): Promise<CreateUserResponse> => {
    const response = await axiosClient.post<CreateUserResponse>(
      "/api/users",
      payload
    );
    return response.data;
  },

  // PATCH /api/users/{id}
  update: async (
    id: string,
    payload: UpdateUserFormValues
  ): Promise<UpdateUserResponse> => {
    const response = await axiosClient.patch<UpdateUserResponse>(
      `/api/users/${id}`,
      payload
    );
    return response.data;
  },

  // DELETE /api/users/{id}
  delete: async (id: string): Promise<DeleteUserResponse> => {
    const response = await axiosClient.delete<DeleteUserResponse>(
      `/api/users/${id}`
    );
    return response.data;
  },

  // PATCH /api/users/{id}/status
  changeStatus: async (
    id: string,
    payload: ChangeUserStatusFormValues
  ): Promise<ChangeUserStatusResponse> => {
    const response = await axiosClient.patch<ChangeUserStatusResponse>(
      `/api/users/${id}/status`,
      payload
    );
    return response.data;
  },
};

export default userApi;
