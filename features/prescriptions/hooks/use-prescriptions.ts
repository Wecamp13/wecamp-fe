"use client";

import {
  keepPreviousData,
  queryOptions,
  useQueries,
  useQuery,
} from "@tanstack/react-query";

import medicalRecordApi from "@/features/medical-records/api/medical-record.api";
import type {
  MedicalRecordQuery,
  MedicalRecordResponse,
} from "@/features/medical-records/types/medical-record.types";
import { ApiError } from "@/lib/errors";
import { getPrescription, getPrescriptionItems } from "../api/prescription.api";
import type { PrescriptionItemQuery } from "../types/prescription.types";
import { prescriptionQueryKeys } from "./prescription-query-keys";

function retryServerError(count: number, error: Error): boolean {
  return count < 1 && error instanceof ApiError && error.statusCode >= 500;
}

const recordOptions = (viewerId: string, medicalRecordId: string) =>
  queryOptions({
    queryKey: prescriptionQueryKeys.record(viewerId, medicalRecordId),
    queryFn: async ({ signal }) =>
      (
        await medicalRecordApi.detail(medicalRecordId, {
          signal,
          skipErrorToast: true,
        })
      ).data,
    retry: retryServerError,
  });

const prescriptionOptions = (viewerId: string, medicalRecordId: string) =>
  queryOptions({
    queryKey: prescriptionQueryKeys.detail(viewerId, medicalRecordId),
    queryFn: ({ signal }) => getPrescription(medicalRecordId, signal),
    retry: retryServerError,
  });

// No API lists prescriptions, so the list pages through medical records.
export function usePrescriptionRecords(
  viewerId: string,
  { page, limit }: { page: number; limit: number },
) {
  const params: MedicalRecordQuery = {
    page,
    limit,
    sort_by: "appointment_date",
    sort_order: "DESC",
  };

  return useQuery({
    queryKey: prescriptionQueryKeys.records(viewerId, params),
    queryFn: async ({ signal }) =>
      (await medicalRecordApi.list(params, { signal, skipErrorToast: true }))
        .data,
    placeholderData: keepPreviousData,
    retry: retryServerError,
  });
}

// The record list has only ids, so every row loads its own names and
// prescription. A failure stays in its row.
export function usePrescriptionRows(
  viewerId: string,
  records: MedicalRecordResponse[],
) {
  const details = useQueries({
    queries: records.map(({ id }) => recordOptions(viewerId, id)),
  });
  const prescriptions = useQueries({
    queries: records.map(({ id }) => prescriptionOptions(viewerId, id)),
  });

  return records.map((record, index) => ({
    id: record.id,
    visitDate: record.appointment_date,
    details: details[index],
    prescription: prescriptions[index],
  }));
}

export type PrescriptionRow = ReturnType<typeof usePrescriptionRows>[number];

export function usePrescriptionRecord(
  viewerId: string,
  medicalRecordId: string,
) {
  return useQuery(recordOptions(viewerId, medicalRecordId));
}

export function usePrescription(viewerId: string, medicalRecordId: string) {
  return useQuery(prescriptionOptions(viewerId, medicalRecordId));
}

export function usePrescriptionItems(
  viewerId: string,
  prescriptionId: string,
  { page, limit }: { page: number; limit: number },
) {
  const params: PrescriptionItemQuery = {
    page,
    limit,
    sort_by: "medication_name",
    sort_order: "ASC",
  };

  return useQuery({
    queryKey: prescriptionQueryKeys.items(viewerId, prescriptionId, params),
    queryFn: ({ signal }) =>
      getPrescriptionItems(prescriptionId, params, signal),
    placeholderData: keepPreviousData,
    retry: retryServerError,
  });
}
