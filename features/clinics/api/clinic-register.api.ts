import axiosClient from "@/api/axios-client";
import { ClinicRegisterFormValues } from "../schemas/clinic-register.schemas";
import { ClinicRegisterResponse } from "../types/clinic-register.types";

const clinicRegisterApi = {
  register: async (
    data: ClinicRegisterFormValues
  ): Promise<ClinicRegisterResponse> => {
    const response = await axiosClient.post<ClinicRegisterResponse>(
      "/api/clinics/register",
      data
    );

    return response.data;
  },
};

export default clinicRegisterApi;
