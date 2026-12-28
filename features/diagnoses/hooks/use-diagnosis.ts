import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import diagnosisApi from "../api/diagnosis.api";
import {
  CreateDiagnosisFormValues,
  UpdateDiagnosisFormValues,
} from "../schemas/diagnosis.schemas";

const DIAGNOSIS_QUERY_KEY = ["diagnoses"];

const useDiagnosis = () => {
  const queryClient = useQueryClient();

  const useDiagnosisList = (medicalRecordId: string) =>
    useQuery({
      queryKey: [...DIAGNOSIS_QUERY_KEY, medicalRecordId],
      queryFn: () => diagnosisApi.list(medicalRecordId),
      select: (response) => response.data,
      enabled: !!medicalRecordId,
    });

  const useCreateDiagnosis = (medicalRecordId: string) =>
    useMutation({
      mutationFn: (payload: CreateDiagnosisFormValues) =>
        diagnosisApi.create(medicalRecordId, payload),

      onSuccess: () => {
        queryClient.invalidateQueries({
          queryKey: [...DIAGNOSIS_QUERY_KEY, medicalRecordId],
        });

        queryClient.invalidateQueries({
          queryKey: ["medical-records", "detail", medicalRecordId],
        });

        queryClient.invalidateQueries({
          queryKey: ["appointment-medical-records"],
        });
      },
    });

  const useUpdateDiagnosis = (medicalRecordId: string) =>
    useMutation({
      mutationFn: ({
        id,
        payload,
      }: {
        id: string;
        payload: UpdateDiagnosisFormValues;
      }) => diagnosisApi.update(id, payload),

      onSuccess: () => {
        queryClient.invalidateQueries({
          queryKey: [...DIAGNOSIS_QUERY_KEY, medicalRecordId],
        });

        queryClient.invalidateQueries({
          queryKey: ["medical-records", "detail", medicalRecordId],
        });

        queryClient.invalidateQueries({
          queryKey: ["appointment-medical-records"],
        });
      },
    });

  const useDeleteDiagnosis = (medicalRecordId: string) =>
    useMutation({
      mutationFn: (id: string) => diagnosisApi.remove(id),

      onSuccess: () => {
        queryClient.invalidateQueries({
          queryKey: [...DIAGNOSIS_QUERY_KEY, medicalRecordId],
        });

        queryClient.invalidateQueries({
          queryKey: ["medical-records", "detail", medicalRecordId],
        });

        queryClient.invalidateQueries({
          queryKey: ["appointment-medical-records"],
        });
      },
    });

  return {
    useDiagnosisList,
    useCreateDiagnosis,
    useUpdateDiagnosis,
    useDeleteDiagnosis,
  };
};

export default useDiagnosis;
