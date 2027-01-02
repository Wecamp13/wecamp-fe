import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  listClinics,
  listPets,
  listServices,
  requestAppointment,
} from "../api/appointments";
import { useRefreshAppointments } from "./use-refresh-appointments";

export function useBooking(
  userId: string,
  clinicId: string,
  /** `false` when the clinic and service are already known. */
  loadOptions = true,
) {
  const cache = useQueryClient();
  const refresh = useRefreshAppointments(userId);
  const pets = useQuery({
    queryKey: ["booking-pets", userId],
    queryFn: ({ signal }) => listPets(signal),
    gcTime: 0,
  });
  const clinics = useQuery({
    queryKey: ["booking-clinics", userId],
    queryFn: ({ signal }) => listClinics(signal),
    enabled: loadOptions,
  });
  const knownClinic = clinics.data?.some((item) => item.id === clinicId);
  const services = useQuery({
    queryKey: ["booking-services", userId, clinicId],
    queryFn: ({ signal }) => listServices(clinicId, signal),
    enabled: loadOptions && Boolean(knownClinic),
    retry: false,
  });
  const create = useMutation({
    mutationFn: requestAppointment,
    retry: false,
    onSuccess: (appointment) => {
      void refresh();
      cache.setQueryData(["appointments", userId, appointment.id], appointment);
    },
  });
  return { pets, clinics, services, create };
}
