import { QueryRequest } from "@/types/request/query-request.type";
import { DataResponse } from "@/types/response/data-response.type";
import { TableResponse } from "@/types/response/table-response.type";

// GET /api/users
// req
export interface QueryListUser extends QueryRequest {
  email?: string;
  full_name?: string;
  phone?: string;
  role?: "ADMIN" | "CLINIC_ADMIN" | "CUSTOMER";
}

// res
export interface UserRole {
  id: string;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
  name: string;
  description: string;
}

export interface User {
  id: string;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
  email: string;
  full_name: string;
  phone: string;
  avatar_url: string | null;
  is_active: boolean;
  roles: UserRole[];
}

export type UserListResponse = TableResponse<User>;

// GET /api/users/{id}
export type UserDetailResponse = DataResponse<User>;

// POST /api/users
export type CreateUserResponse = DataResponse<User>;

// PATCH /api/users/{id}
export type UpdateUserResponse = DataResponse<User>;

// DELETE /api/users/{id}
export type DeleteUserResponse = DataResponse<string | null>;

// PATCH /api/users/{id}/status
export type ChangeUserStatusResponse = DataResponse<User>;
