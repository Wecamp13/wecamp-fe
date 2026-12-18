import { QueryRequest } from "@/types/request/query-request.type";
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
