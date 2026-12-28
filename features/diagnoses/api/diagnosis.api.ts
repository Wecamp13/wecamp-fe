import axiosClient from "@/api/axios-client";
import {
  CreateDiagnosisFormValues,
  UpdateDiagnosisFormValues,
} from "../schemas/diagnosis.schemas";
import {
  CreateDiagnosisResponse,
  DiagnosisListResponse,
  DiagnosisResponse,
} from "../types/diagnosis.types";

const diagnosisApi = {
  list: async (medicalRecordId: string): Promise<DiagnosisListResponse> => {
    const response = await axiosClient.get<DiagnosisListResponse>(
      `/api/medical-records/${medicalRecordId}/diagnoses`
    );

    return response.data;
  },

  create: async (
    medicalRecordId: string,
    payload: CreateDiagnosisFormValues
  ): Promise<CreateDiagnosisResponse> => {
    const response = await axiosClient.post<CreateDiagnosisResponse>(
      `/api/medical-records/${medicalRecordId}/diagnoses`,
      payload
    );

    return response.data;
  },

  update: async (
    id: string,
    payload: UpdateDiagnosisFormValues
  ): Promise<DiagnosisResponse> => {
    const response = await axiosClient.patch<DiagnosisResponse>(
      `/api/diagnoses/${id}`,
      payload
    );

    return response.data;
  },

  remove: async (id: string): Promise<void> => {
    await axiosClient.delete(`/api/diagnoses/${id}`);
  },
};

export default diagnosisApi;
