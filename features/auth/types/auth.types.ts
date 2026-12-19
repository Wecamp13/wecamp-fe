import { DataResponse } from "@/types/response/data-response.type";

// POST /api/auth/login
export interface AuthRole {
  id: string;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
  name: string;
  description: string;
}

export interface AuthUser {
  id: string;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
  email: string;
  full_name: string;
  phone: string;
  avatar_url: string | null;
  is_active: boolean;
  roles: AuthRole[];
}

export interface AuthLoginResponseData {
  access_token: string;
  refresh_token: string;
  user: AuthUser;
}

export type AuthLoginResponse = DataResponse<AuthLoginResponseData>;

// POST /api/auth/register
export type AuthRegisterResponse = DataResponse<AuthUser>;

// POST /api/auth/logout
// res
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type LogoutResponse = DataResponse<any>;
