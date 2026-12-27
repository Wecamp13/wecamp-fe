import { useQuery } from "@tanstack/react-query";

import { ApiError } from "@/lib/errors";
import appointmentMedRecordApi from "../api/appointment-med-record.api";

const APPOINTMENT_MED_RECORD_QUERY_KEY = ["appointment-medical-records"];

const useAppointmentMedRecord = () => {
  const useAppointmentMedRecordDetail = (appointmentId: string) =>
    useQuery({
      queryKey: [...APPOINTMENT_MED_RECORD_QUERY_KEY, appointmentId],
      queryFn: () => appointmentMedRecordApi.detail(appointmentId),
      select: (response) => response.data,
      enabled: !!appointmentId,
      retry: (failureCount, error) => {
        if (
          error instanceof ApiError &&
          (error.statusCode === 400 ||
            error.statusCode === 403 ||
            error.statusCode === 404)
        ) {
          return false;
        }
        return failureCount < 2;
      },
    });

  return {
    useAppointmentMedRecordDetail,
  };
};

export default useAppointmentMedRecord;
