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

export type ClinicListResponse = TableResponse<Clinic>;
export type ClinicDetailResponse = DataResponse<Clinic>;
export type ClinicListData = ClinicListResponse["data"];
export type ClinicListMeta = ClinicListData["meta"];
