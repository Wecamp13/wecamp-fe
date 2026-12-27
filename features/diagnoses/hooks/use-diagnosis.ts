import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import diagnosisApi, {
  CreateDiagnosisPayload,
  UpdateDiagnosisPayload,
} from "../api/diagnosis.api";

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
      mutationFn: (payload: CreateDiagnosisPayload) =>
        diagnosisApi.create(medicalRecordId, payload),
      onSuccess: () => {
        queryClient.invalidateQueries({
          queryKey: [...DIAGNOSIS_QUERY_KEY, medicalRecordId],
        });
      },
    });

  const useUpdateDiagnosis = (medicalRecordId: string) =>
    useMutation({
      mutationFn: ({ id, payload }: { id: string; payload: UpdateDiagnosisPayload }) =>
        diagnosisApi.update(id, payload),
      onSuccess: () => {
        queryClient.invalidateQueries({
          queryKey: [...DIAGNOSIS_QUERY_KEY, medicalRecordId],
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
