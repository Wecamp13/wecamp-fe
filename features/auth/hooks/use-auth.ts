import { useMutation } from "@tanstack/react-query";
import {
  AuthLoginFormValues,
  AuthRegisterFormValues,
  LogoutFormValues,
} from "../schemas/auth.schemas";
import authApi from "../api/auth.api";

const useAuth = () => {
  const useAuthLogin = () => {
    return useMutation({
      mutationFn: (payload: AuthLoginFormValues) => authApi.login(payload),
    });
  };

  const useAuthRegister = () =>
    useMutation({
      mutationFn: (payload: AuthRegisterFormValues) =>
        authApi.register(payload),
    });

  const useAuthLogout = () => {
    return useMutation({
      mutationFn: (payload: LogoutFormValues) => authApi.logout(payload),
    });
  };

  return {
    useAuthLogin,
    useAuthRegister,
    useAuthLogout,
  };
};

export default useAuth;
