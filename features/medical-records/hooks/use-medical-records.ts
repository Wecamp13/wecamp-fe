import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import medicalRecordApi from "../api/medical-record.api";
import { MedicalRecordQuery } from "../types/medical-record.types";
import { UpdateMedicalRecordSchema } from "../schemas/medical-record.schemas";

const MEDICAL_RECORD_QUERY_KEY = ["medical-records"];

const useMedicalRecord = () => {
  const queryClient = useQueryClient();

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

  const useMedicalRecordUpdate = () =>
    useMutation({
      mutationFn: ({
        id,
        data,
      }: {
        id: string;
        data: UpdateMedicalRecordSchema;
      }) => medicalRecordApi.update(id, data),

      onSuccess: (_, variables) => {
        queryClient.invalidateQueries({
          queryKey: [...MEDICAL_RECORD_QUERY_KEY, "detail", variables.id],
        });

        queryClient.invalidateQueries({
          queryKey: MEDICAL_RECORD_QUERY_KEY,
        });

        queryClient.invalidateQueries({
          queryKey: ["appointment-medical-records"],
        });
      },
    });

  return {
    useMedicalRecordList,
    useMedicalRecordDetail,
    useMedicalRecordUpdate,
  };
};

export default useMedicalRecord;
