import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import userApi from "../api/user.api";
import {
  ChangeUserStatusFormValues,
  CreateUserFormValues,
  UpdateUserFormValues,
} from "../schemas/user.schemas";
import { QueryListUser } from "../types/user.types";

export const USER_QUERY_KEY = ["users"];

const useUser = () => {
  const queryClient = useQueryClient();

  // GET /api/users
  const useUserList = (params: QueryListUser) => {
    return useQuery({
      queryKey: [...USER_QUERY_KEY, params],
      queryFn: () => userApi.list(params),
      select: (response) => response.data,
    });
  };

  // GET /api/users/{id}
  const useUserDetail = (id: string) => {
    return useQuery({
      queryKey: [...USER_QUERY_KEY, "detail", id],
      queryFn: () => userApi.detail(id),
      select: (response) => response.data,
      enabled: !!id,
    });
  };

  // POST /api/users
  const useUserCreate = () => {
    return useMutation({
      mutationFn: (payload: CreateUserFormValues) => userApi.create(payload),
      onSuccess: () => {
        queryClient.invalidateQueries({
          queryKey: USER_QUERY_KEY,
        });
      },
    });
  };

  // PATCH /api/users/{id}
  const useUserUpdate = () => {
    return useMutation({
      mutationFn: ({
        id,
        payload,
      }: {
        id: string;
        payload: UpdateUserFormValues;
      }) => userApi.update(id, payload),
      onSuccess: (_, variables) => {
        queryClient.invalidateQueries({
          queryKey: USER_QUERY_KEY,
        });

        queryClient.invalidateQueries({
          queryKey: [...USER_QUERY_KEY, "detail", variables.id],
        });
      },
    });
  };

  // DELETE /api/users/{id}
  const useUserDelete = () => {
    return useMutation({
      mutationFn: (id: string) => userApi.delete(id),
      onSuccess: () => {
        queryClient.invalidateQueries({
          queryKey: USER_QUERY_KEY,
        });
      },
    });
  };

  // PATCH /api/users/{id}/status
  const useUserChangeStatus = () => {
    return useMutation({
      mutationFn: ({
        id,
        payload,
      }: {
        id: string;
        payload: ChangeUserStatusFormValues;
      }) => userApi.changeStatus(id, payload),
      onSuccess: (_, variables) => {
        queryClient.invalidateQueries({
          queryKey: USER_QUERY_KEY,
        });

        queryClient.invalidateQueries({
          queryKey: [...USER_QUERY_KEY, "detail", variables.id],
        });
      },
    });
  };

  return {
    useUserList,
    useUserDetail,
    useUserCreate,
    useUserUpdate,
    useUserDelete,
    useUserChangeStatus,
  };
};

export default useUser;
