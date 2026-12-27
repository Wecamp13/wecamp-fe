import axiosClient from "@/api/axios-client";
import { AppointmentMedicalRecordResponse } from "../types/appointment-med-record.types";

const appointmentMedRecordApi = {
  // GET /api/appointments/{appointmentId}/medical-record
  detail: async (
    appointmentId: string
  ): Promise<AppointmentMedicalRecordResponse> => {
    const response = await axiosClient.get<AppointmentMedicalRecordResponse>(
      `/api/appointments/${appointmentId}/medical-record`
    );

    return response.data;
  },
};

export default appointmentMedRecordApi;
