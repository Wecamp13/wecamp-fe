import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import appointmentMedRecordApi from "../api/appointment-med-record.api";
import { CreateAppointmentMedicalRecordRequest } from "../types/appointment-med-record.types";

const APPOINTMENT_MED_RECORD_QUERY_KEY = ["appointment-medical-records"];

const useAppointmentMedRecord = () => {
  const queryClient = useQueryClient();

  const useAppointmentMedRecordDetail = (
    appointmentId: string,
    options: { enabled?: boolean } = {}
  ) =>
    useQuery({
      queryKey: [...APPOINTMENT_MED_RECORD_QUERY_KEY, appointmentId],
      queryFn: () => appointmentMedRecordApi.detail(appointmentId),
      select: (response) => response.data,
      enabled: !!appointmentId && (options.enabled ?? true),
      retry: false,
    });

  // POST /api/appointments/{appointmentId}/medical-record
  const useAppointmentMedRecordCreate = () =>
    useMutation({
      mutationFn: ({
        appointmentId,
        data,
      }: {
        appointmentId: string;
        data: CreateAppointmentMedicalRecordRequest;
      }) => appointmentMedRecordApi.create(appointmentId, data),

      onSuccess: (_, variables) => {
        queryClient.invalidateQueries({
          queryKey: [
            ...APPOINTMENT_MED_RECORD_QUERY_KEY,
            variables.appointmentId,
          ],
        });

        queryClient.invalidateQueries({
          queryKey: ["medical-records"],
        });

        queryClient.invalidateQueries({
          queryKey: ["appointments"],
        });
      },
    });

  return {
    useAppointmentMedRecordDetail,
    useAppointmentMedRecordCreate,
  };
};

export default useAppointmentMedRecord;
