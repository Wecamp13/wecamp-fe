import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  updateClinicServiceStatus,
  type ClinicServicesPage,
} from "../api/clinic-services-api";
import { clinicServiceKeys } from "@/features/clinic-services/hooks/use-clinic-services";

export function useUpdateClinicServiceStatus(
  clinicId: string,
  serviceId: string,
) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (isActive: boolean) =>
      updateClinicServiceStatus({ clinicId, serviceId, isActive }),
    onSuccess: (service) => {
      queryClient.setQueryData(
        clinicServiceKeys.detail(clinicId, serviceId),
        service,
      );

      queryClient.setQueriesData<ClinicServicesPage>(
        { queryKey: clinicServiceKeys.lists(clinicId) },
        (currentPage) => {
          if (!currentPage) {
            return currentPage;
          }

          return {
            ...currentPage,
            items: currentPage.items.map((item) =>
              item.id === service.id ? service : item,
            ),
          };
        },
      );

      void queryClient.invalidateQueries({
        queryKey: clinicServiceKeys.lists(clinicId),
      });
    },
  });
}
