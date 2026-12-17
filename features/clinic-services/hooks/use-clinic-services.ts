"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createClinicService,
  deleteClinicService,
  fetchClinicServiceDetails,
  fetchClinicServices,
  type CreateClinicServiceRequest,
  type UpdateClinicServiceRequest,
  type ClinicServiceDetails,
  type ClinicServicesPage,
  type ClinicService,
  updateClinicService,
} from "../api/clinic-services-api";

export const clinicServiceKeys = {
  clinic: (clinicId: string) => ["clinic-services", clinicId] as const,
  lists: (clinicId: string) =>
    [...clinicServiceKeys.clinic(clinicId), "list"] as const,
  list: (clinicId: string, page: number, limit: number) =>
    [...clinicServiceKeys.lists(clinicId), page, limit] as const,
  detail: (clinicId: string, serviceId: string) =>
    ["clinic-services", clinicId, "detail", serviceId] as const,
};

export function useClinicServices(
  clinicId: string,
  page: number,
  limit: number,
) {
  return useQuery({
    queryKey: clinicServiceKeys.list(clinicId, page, limit),
    queryFn: () => fetchClinicServices(clinicId, page, limit),
    enabled: clinicId.trim().length > 0,
  });
}

export function useCreateClinicService(clinicId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (request: CreateClinicServiceRequest) =>
      createClinicService(clinicId, request),
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: clinicServiceKeys.clinic(clinicId),
      }),
  });
}

export function useUpdateClinicService(clinicId: string, serviceId: string) {
  const queryClient = useQueryClient();
  const detailQueryKey = clinicServiceKeys.detail(clinicId, serviceId);
  const listQueryKey = clinicServiceKeys.lists(clinicId);

  return useMutation({
    mutationFn: (request: UpdateClinicServiceRequest) =>
      updateClinicService(clinicId, serviceId, request),
    onSuccess: async (updatedService) => {
      queryClient.setQueryData<ClinicServiceDetails>(
        detailQueryKey,
        updatedService,
      );
      queryClient.setQueriesData<ClinicServicesPage>(
        { queryKey: listQueryKey },
        (currentPage) => {
          if (!currentPage) {
            return currentPage;
          }

          return {
            ...currentPage,
            items: currentPage.items.map((service): ClinicService =>
              service.id === updatedService.id
                ? updatedService
                : service,
            ),
          };
        },
      );

      await queryClient.invalidateQueries({ queryKey: listQueryKey });
    },
  });
}

export function useDeleteClinicService(clinicId: string, serviceId: string) {
  const queryClient = useQueryClient();
  const detailQueryKey = clinicServiceKeys.detail(clinicId, serviceId);
  const listQueryKey = clinicServiceKeys.lists(clinicId);

  return useMutation({
    mutationFn: () => deleteClinicService(clinicId, serviceId),
    onSuccess: async () => {
      queryClient.setQueriesData<ClinicServicesPage>(
        { queryKey: listQueryKey },
        (currentPage) => {
          if (!currentPage) {
            return currentPage;
          }

          const total = Math.max(0, currentPage.meta.total - 1);
          return {
            ...currentPage,
            items: currentPage.items.filter(
              (service) => service.id !== serviceId,
            ),
            meta: {
              ...currentPage.meta,
              total,
              total_pages: Math.ceil(total / currentPage.meta.limit),
            },
          };
        },
      );
      queryClient.removeQueries({
        queryKey: detailQueryKey,
        exact: true,
      });

      await queryClient.invalidateQueries({ queryKey: listQueryKey });
    },
  });
}

export function useClinicServiceDetails(
  clinicId: string,
  serviceId: string,
) {
  return useQuery({
    queryKey: clinicServiceKeys.detail(clinicId, serviceId),
    queryFn: () => fetchClinicServiceDetails(clinicId, serviceId),
    enabled: clinicId.trim().length > 0 && serviceId.trim().length > 0,
  });
}
