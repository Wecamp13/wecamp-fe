import { useMutation } from "@tanstack/react-query";
import {
  AuthLoginFormValues,
  AuthRegisterFormValues,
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

  return {
    useAuthLogin,
    useAuthRegister,
  };
};

export default useAuth;
