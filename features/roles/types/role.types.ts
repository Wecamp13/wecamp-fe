import { QueryRequest } from "@/types/request/query-request.type";
import { DataResponse } from "@/types/response/data-response.type";
import { TableResponse } from "@/types/response/table-response.type";

// GET /api/roles
// req
export interface QueryListUser extends QueryRequest {
  name?: string;
  description?: string;
}

// res
export interface Role {
  id: string;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
  name: string;
  description: string;
}

export type RoleListResponse = TableResponse<Role>;

// GET /api/roles/{id}
export type RoleDetailResponse = DataResponse<Role>;

// PATCH /api/roles/{id}
export type RoleUpdateResponse = DataResponse<Role>;
