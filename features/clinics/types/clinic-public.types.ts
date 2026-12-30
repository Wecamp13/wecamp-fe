import { QueryRequest } from "@/types/request/query-request.type";
import { TableResponse } from "@/types/response/table-response.type";

export interface ClinicPublicQuery extends QueryRequest {
  clinic_name?: string;
  service_name?: string;
  city?: string;
  min_price?: number;
  max_price?: number;
}

interface ClinicServiceData {
  id: string;
  name: string;
  price: string;
}

export interface ClinicListItem {
  id: string;
  name: string;
  description: string;
  address: string;
  city: string;
  latitude: string;
  longitude: string;
  logo_url: string;
  services: ClinicServiceData[];
}

export type ClinicPublicResponse = TableResponse<ClinicListItem>;
