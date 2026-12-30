import axiosClient from "@/api/axios-client";
import {
  ClinicPublicQuery,
  ClinicPublicResponse,
} from "../types/clinic-public.types";

export const clinicPublicApi = {
  listPublic: async (
    params: ClinicPublicQuery
  ): Promise<ClinicPublicResponse> => {
    const response = await axiosClient.get<ClinicPublicResponse>(
      "/api/clinics/public",
      { params }
    );

    return response.data;
  },
};
