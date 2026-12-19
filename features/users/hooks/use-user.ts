import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import userApi from "../api/user.api";
import { QueryListUser } from "../types/user.types";
import { CreateUserFormValues } from "../schemas/user.schemas";

const USER_QUERY_KEY = ["users"];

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
      mutationFn: (data: CreateUserFormValues) => userApi.create(data),
      onSuccess: () => {
        queryClient.invalidateQueries({
          queryKey: USER_QUERY_KEY,
        });
      },
    });
  };

  return {
    useUserList,
    useUserDetail,
    useUserCreate,
  };
};

export default useUser;
