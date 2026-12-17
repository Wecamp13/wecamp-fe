import axiosClient from "@/api/axios-client";
import { AuthLoginFormValues } from "../schemas/auth.schemas";
import { AuthLoginResponse } from "../types/auth.types";

const authApi = {
  // POST /api/auth/login
  login: async (payload: AuthLoginFormValues): Promise<AuthLoginResponse> => {
    const { data } = await axiosClient.post<AuthLoginResponse>(
      "/api/auth/login",
      payload
    );

    return data;
  },
};

export default authApi;
