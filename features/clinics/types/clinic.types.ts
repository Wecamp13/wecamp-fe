import type { DataResponse } from "@/types/response/data-response.type";
import type { TableResponse } from "@/types/response/table-response.type";

export interface Clinic {
  id: string;
  name: string;
  description: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  city: string | null;
  latitude: number | null;
  longitude: number | null;
  logo_url: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export type ClinicSortBy = "name" | "city" | "created_at";
export type ClinicSortOrder = "ASC" | "DESC";

export interface ClinicListParams {
  page: number;
  /** `-1` returns every matching clinic without paginating. */
  limit: number;
  name?: string;
  city?: string;
  sort_by?: ClinicSortBy;
  sort_order?: ClinicSortOrder;
}

export interface ClinicReadOptions {
  skipAuth?: boolean;
  signal?: AbortSignal;
}

export interface ClinicService {
  id: string;
  clinic_id: string;
  name: string;
  description: string | null;
  symptoms: string | null;
  price: number;
  duration_minutes: number;
  is_active: boolean;
}

export interface ClinicServiceListParams {
  page: number;
  limit: number;
}

export interface CreateClinicPayload {
  name: string;
  description?: string;
  phone?: string;
  email?: string;
  address?: string;
  city?: string;
  latitude?: number;
  longitude?: number;
  logo_url?: string;
}

export interface UpdateClinicPayload {
  name: string;
  description: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  city: string | null;
  latitude: number | null;
  longitude: number | null;
  logo_url: string | null;
}

export interface UpdateClinicStatusPayload {
  is_active: boolean;
}

export type ClinicAdminSortBy = "joined_at";

export interface ClinicAdminListItem {
  user_id: string;
  clinic_id: string;
  joined_at: string;
  email: string;
  full_name: string;
  phone: string | null;
  avatar_url: string | null;
}

export interface AssignClinicAdminPayload {
  user_id: string;
}

export interface ClinicAdminListParams {
  page: number;
  limit: number;
  sort_by?: ClinicAdminSortBy;
  sort_order?: ClinicSortOrder;
}

export type ClinicListResponse = TableResponse<Clinic>;
export type ClinicDetailResponse = DataResponse<Clinic>;
export type CreateClinicResponse = ClinicDetailResponse;
export type UpdateClinicResponse = ClinicDetailResponse;
export type UpdateClinicStatusResponse = ClinicDetailResponse;
export type DeleteClinicResponse = DataResponse<null>;
export type ClinicServiceListResponse = TableResponse<ClinicService>;
export type ClinicServiceDetailResponse = DataResponse<ClinicService>;
export type ClinicAdminListResponse = TableResponse<ClinicAdminListItem>;
export type AssignClinicAdminResponse = DataResponse<ClinicAdminListItem>;
export type RemoveClinicAdminResponse = DataResponse<null>;
export type ClinicListData = ClinicListResponse["data"];
export type ClinicListMeta = ClinicListData["meta"];
export type ClinicServiceListData = ClinicServiceListResponse["data"];
export type ClinicAdminListData = ClinicAdminListResponse["data"];
