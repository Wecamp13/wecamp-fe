import { useMutation, useQueryClient } from "@tanstack/react-query";
import { updateClinicServiceStatus } from "../api/clinic-services.api";
import { clinicServiceKeys } from "@/features/clinic-services/hooks/use-clinic-services";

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
        clinicServiceKeys.detail(clinicId, serviceId),
        service,
      );
      await queryClient.invalidateQueries({
        queryKey: clinicServiceKeys.lists(clinicId),
      });
    },
  });
}
