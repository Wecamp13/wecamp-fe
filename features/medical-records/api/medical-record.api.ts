import axiosClient from "@/api/axios-client";
import {
  MedicalRecordQuery,
  MedicalRecordListResponse,
  MedicalRecordDetailResponse,
} from "../types/medical-record.types";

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
};

export default medicalRecordApi;
