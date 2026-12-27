import { useQuery } from "@tanstack/react-query";

import medicalRecordApi from "../api/medical-record.api";
import { MedicalRecordQuery } from "../types/medical-record.types";

const MEDICAL_RECORD_QUERY_KEY = ["medical-records"];

const useMedicalRecord = () => {
  const useMedicalRecordList = (params: MedicalRecordQuery) =>
    useQuery({
      queryKey: [...MEDICAL_RECORD_QUERY_KEY, params],
      queryFn: () => medicalRecordApi.list(params),
      select: (response) => response.data,
    });

  const useMedicalRecordDetail = (id: string) =>
    useQuery({
      queryKey: [...MEDICAL_RECORD_QUERY_KEY, "detail", id],
      queryFn: () => medicalRecordApi.detail(id),
      select: (response) => response.data,
      enabled: !!id,
    });

  return {
    useMedicalRecordList,
    useMedicalRecordDetail,
  };
};

export default useMedicalRecord;
