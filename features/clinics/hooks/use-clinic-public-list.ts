import { useQuery } from "@tanstack/react-query";

import { clinicPublicApi } from "../api/clinic-public.api";
import { clinicQueryKeys } from "./clinic-query-keys";
import { ClinicPublicQuery } from "../types/clinic-public.types";

export const useClinicPublicList = (params: ClinicPublicQuery) => {
  return useQuery({
    queryKey: clinicQueryKeys.publicList(params),
    queryFn: () => clinicPublicApi.listPublic(params),
    select: (response) => response.data,
  });
};
