import axiosClient from "@/api/axios-client";
import {
  AuthLoginFormValues,
  AuthRegisterFormValues,
  LogoutFormValues,
} from "../schemas/auth.schemas";
import {
  AuthLoginResponse,
  AuthRegisterResponse,
  LogoutResponse,
} from "../types/auth.types";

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

  // POST /api/auth/logout
  logout: async (payload: LogoutFormValues): Promise<LogoutResponse> => {
    const { data } = await axiosClient.post<LogoutResponse>(
      "/api/auth/logout",
      payload
    );

    return data;
  },
};

export default authApi;
