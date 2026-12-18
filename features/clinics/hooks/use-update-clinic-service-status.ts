import { useMutation, useQueryClient } from "@tanstack/react-query";
import { updateClinicServiceStatus } from "../api/clinic-services.api";

export const clinicServiceQueryKeys = {
  lists: (clinicId: string) => ["clinic-services", clinicId] as const,
  detail: (clinicId: string, serviceId: string) =>
    ["clinic-service", clinicId, serviceId] as const,
};

export function useUpdateClinicServiceStatus(
  clinicId: string,
  serviceId: string,
) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (isActive: boolean) =>
      updateClinicServiceStatus({ clinicId, serviceId, isActive }),
    onSuccess: async (service) => {
      queryClient.setQueryData(
        clinicServiceQueryKeys.detail(clinicId, serviceId),
        service,
      );
      await queryClient.invalidateQueries({
        queryKey: clinicServiceQueryKeys.lists(clinicId),
      });
    },
  });
}
