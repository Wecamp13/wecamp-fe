import { DataResponse } from "@/types/response/data-response.type";

export interface ClinicRegisterAdmin {
  id: string;
  email: string;
  full_name: string;
}

export interface ClinicRegisterData {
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
  clinic_admin: ClinicRegisterAdmin;
}

export type ClinicRegisterResponse = DataResponse<ClinicRegisterData>;
