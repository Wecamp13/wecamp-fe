import type { z } from "zod";
import type { petListSchema } from "../schemas/pet-list.schema";

export interface PetListParams {
  page: number;
  limit: number;
  search?: string;
}

export type PetListResponse = z.infer<typeof petListSchema>;
export type PetListItem = PetListResponse["data"]["items"][number];
export type PetListMeta = PetListResponse["data"]["meta"];
