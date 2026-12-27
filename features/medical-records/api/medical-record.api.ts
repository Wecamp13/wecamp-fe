import axiosClient from "@/api/axios-client";
import {
  MedicalRecordQuery,
  MedicalRecordListResponse,
  MedicalRecordDetailResponse,
  MedicalRecordUpdateResponse,
} from "../types/medical-record.types";
import { UpdateMedicalRecordSchema } from "../schemas/medical-record.schemas";

const medicalRecordApi = {
  // GET /api/medical-records
  list: async (
    params: MedicalRecordQuery
  ): Promise<MedicalRecordListResponse> => {
    const response = await axiosClient.get<MedicalRecordListResponse>(
      "/api/medical-records",
      { params }
    );

    return response.data;
  },

  // GET /api/medical-records/{id}
  detail: async (id: string): Promise<MedicalRecordDetailResponse> => {
    const response = await axiosClient.get<MedicalRecordDetailResponse>(
      `/api/medical-records/${id}`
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
