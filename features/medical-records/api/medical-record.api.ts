import axiosClient from "@/api/axios-client";
import {
  MedicalRecordQuery,
  MedicalRecordListResponse,
  MedicalRecordDetailResponse,
  MedicalRecordUpdateResponse,
} from "../types/medical-record.types";
import { UpdateMedicalRecordSchema } from "../schemas/medical-record.schemas";

interface RequestOptions {
  signal?: AbortSignal;
  skipErrorToast?: boolean;
}

const medicalRecordApi = {
  // GET /api/medical-records
  list: async (
    params: MedicalRecordQuery,
    options?: RequestOptions
  ): Promise<MedicalRecordListResponse> => {
    const response = await axiosClient.get<MedicalRecordListResponse>(
      "/api/medical-records",
      { ...options, params }
    );

    return response.data;
  },

  // GET /api/medical-records/{id}
  detail: async (
    id: string,
    options?: RequestOptions
  ): Promise<MedicalRecordDetailResponse> => {
    const response = await axiosClient.get<MedicalRecordDetailResponse>(
      `/api/medical-records/${id}`,
      options
    );

    return response.data;
  },

  // PATCH /api/medical-records/{id}
  update: async (
    id: string,
    data: UpdateMedicalRecordSchema
  ): Promise<MedicalRecordUpdateResponse> => {
    const response = await axiosClient.patch<MedicalRecordUpdateResponse>(
      `/api/medical-records/${id}`,
      data
    );

    return response.data;
  },
};

export default medicalRecordApi;
