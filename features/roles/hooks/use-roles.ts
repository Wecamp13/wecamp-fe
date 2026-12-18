import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import roleApi from "../api/role.api";
import { RoleUpdateFormValues } from "../schemas/role.schemas";
import { QueryListUser } from "../types/role.types";

const ROLE_QUERY_KEY = ["roles"];

const useRole = () => {
  const queryClient = useQueryClient();

  // GET /api/roles
  const useRoleList = (params: QueryListUser) => {
    return useQuery({
      queryKey: [...ROLE_QUERY_KEY, params],
      queryFn: () => roleApi.list(params),
      select: (response) => response.data,
    });
  };

  // GET /api/roles/{id}
  const useRoleDetail = (id: string) => {
    return useQuery({
      queryKey: [...ROLE_QUERY_KEY, "detail", id],
      queryFn: () => roleApi.detail(id),
      select: (response) => response.data,
      enabled: !!id,
    });
  };

  // PATCH /api/roles/{id}
  const useRoleUpdate = () => {
    return useMutation({
      mutationFn: ({
        id,
        payload,
      }: {
        id: string;
        payload: RoleUpdateFormValues;
      }) => roleApi.update(id, payload),
      onSuccess: (_, variables) => {
        queryClient.invalidateQueries({
          queryKey: ROLE_QUERY_KEY,
        });

        queryClient.invalidateQueries({
          queryKey: [...ROLE_QUERY_KEY, "detail", variables.id],
        });
      },
    });
  };

  return {
    useRoleList,
    useRoleDetail,
    useRoleUpdate,
  };
};

export default useRole;
