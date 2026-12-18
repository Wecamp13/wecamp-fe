import { z } from "zod";
import axiosClient from "@/api/axios-client";

const profileSchema = z.object({
  id: z.string().min(1),
  roles: z.array(z.string()),
});

export type ProfileIdentity = z.infer<typeof profileSchema>;

export async function getProfileIdentity(signal: AbortSignal): Promise<ProfileIdentity> {
  const { data } = await axiosClient.get<unknown>("/api/profile", { signal });
  return z.object({ data: profileSchema }).parse(data).data;
}
