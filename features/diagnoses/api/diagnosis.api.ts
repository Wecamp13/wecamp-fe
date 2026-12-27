import axiosClient from "@/api/axios-client";
import {
  DiagnosisListResponse,
  DiagnosisResponse,
} from "../types/diagnosis.types";

export interface CreateDiagnosisPayload {
  name: string;
  description?: string | null;
  severity?: string | null;
}

export interface UpdateDiagnosisPayload {
  name?: string;
  description?: string | null;
  severity?: string | null;
}

const diagnosisApi = {
  list: async (medicalRecordId: string): Promise<DiagnosisListResponse> => {
    const response = await axiosClient.get<DiagnosisListResponse>(
      `/api/medical-records/${medicalRecordId}/diagnoses`
    );
    return response.data;
  },
  create: async (
    medicalRecordId: string,
    payload: CreateDiagnosisPayload,
  ): Promise<DiagnosisResponse> => {
    const response = await axiosClient.post<DiagnosisResponse>(
      `/api/medical-records/${medicalRecordId}/diagnoses`,
      payload,
    );
    return response.data;
  },
  update: async (
    id: string,
    payload: UpdateDiagnosisPayload,
  ): Promise<DiagnosisResponse> => {
    const response = await axiosClient.patch<DiagnosisResponse>(
      `/api/diagnoses/${id}`,
      payload,
    );
    return response.data;
  },
  remove: async (id: string): Promise<void> => {
    await axiosClient.delete(`/api/diagnoses/${id}`);
  },
};

export default diagnosisApi;
