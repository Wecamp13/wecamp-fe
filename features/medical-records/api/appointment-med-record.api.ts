import axiosClient from "@/api/axios-client";
import {
  AppointmentMedicalRecordResponse,
  CreateAppointmentMedicalRecordRequest,
} from "../types/appointment-med-record.types";

const appointmentMedRecordApi = {
  // GET /api/appointments/{appointmentId}/medical-record
  detail: async (
    appointmentId: string
  ): Promise<AppointmentMedicalRecordResponse> => {
    const response = await axiosClient.get<AppointmentMedicalRecordResponse>(
      `/api/appointments/${appointmentId}/medical-record`,
      { skipErrorToast: true }
    );

    return response.data;
  },

  // POST /api/appointments/{appointmentId}/medical-record
  create: async (
    appointmentId: string,
    data: CreateAppointmentMedicalRecordRequest
  ): Promise<AppointmentMedicalRecordResponse> => {
    const response = await axiosClient.post<AppointmentMedicalRecordResponse>(
      `/api/appointments/${appointmentId}/medical-record`,
      data,
      { skipErrorToast: true }
    );

    return response.data;
  },
};

export default appointmentMedRecordApi;
