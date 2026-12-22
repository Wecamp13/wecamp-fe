import { useMutation } from "@tanstack/react-query";
import clinicRegisterApi from "../api/clinic-register.api";

const useClinicRegister = () => {
  return useMutation({
    mutationFn: clinicRegisterApi.register,
  });
};

export default useClinicRegister;
