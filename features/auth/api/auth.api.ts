import axiosClient from "@/api/axios-client";
import {
  AuthLoginFormValues,
  AuthRegisterFormValues,
} from "../schemas/auth.schemas";
import { AuthLoginResponse, AuthRegisterResponse } from "../types/auth.types";

const authApi = {
  // POST /api/auth/login
  login: async (payload: AuthLoginFormValues): Promise<AuthLoginResponse> => {
    const { data } = await axiosClient.post<AuthLoginResponse>(
      "/api/auth/login",
      payload
    );

    return data;
  },

  register: async (
    payload: AuthRegisterFormValues
  ): Promise<AuthRegisterResponse> => {
    const { data } = await axiosClient.post<AuthRegisterResponse>(
      "/api/auth/register",
      payload
    );

    return data;
  },
};

export default authApi;
