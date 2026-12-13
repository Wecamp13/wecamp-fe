import axiosClient from "@/api/axios-client";
import type { PetListResponse } from "../types/pet.types";

export async function getMyPets(signal: AbortSignal) {
  const { data } = await axiosClient.get<PetListResponse>("/api/pets", {
    signal,
  });

  return data.data;
}
