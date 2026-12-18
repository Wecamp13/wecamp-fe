import { useQuery } from "@tanstack/react-query";

import roleApi from "../api/role.api";
import { QueryListUser } from "../types/role.types";

const ROLE_QUERY_KEY = ["roles"];

const useRole = () => {
  // GET /api/roles
  const useGetRoles = (params: QueryListUser) => {
    return useQuery({
      queryKey: [...ROLE_QUERY_KEY, params],
      queryFn: () => roleApi.getRoles(params),
      select: (response) => response.data,
    });
  };

  return {
    useGetRoles,
  };
};

export default useRole;
