import { DataResponse } from "@/types/response/data-response.type";

// GET /api/profile
export type UserRole = "ADMIN" | "CLINIC_ADMIN" | "CUSTOMER";

export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  phone: string;
  avatar_url: string | null;
  roles: UserRole[];
  created_at: string;
  updated_at: string;
}

export type UserProfileResponse = DataResponse<UserProfile>;

// PATCH /api/profile
export type UpdateProfileResponse = DataResponse<UserProfile>;

// PATCH /api/profile/change-password
export interface ChangePasswordResponseData {
  id: string;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
  email: string;
  full_name: string;
  phone: string;
  avatar_url: string | null;
  is_active: boolean;
}

export type ChangePasswordResponse = DataResponse<ChangePasswordResponseData>;
