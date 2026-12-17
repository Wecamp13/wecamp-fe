import { useMutation } from "@tanstack/react-query";
import { AuthLoginFormValues } from "../schemas/auth.schemas";
import authApi from "../api/auth.api";

const useAuth = () => {
  const useAuthLogin = () => {
    return useMutation({
      mutationFn: (payload: AuthLoginFormValues) => authApi.login(payload),
    });
  };

  return {
    useAuthLogin,
  };
};

export default useAuth;
