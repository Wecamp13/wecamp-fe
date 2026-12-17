import { z } from "zod";
import axiosClient from "@/api/axios-client";

const imageResponse = z.object({
  code: z.literal(201),
  data: z.object({ fileId: z.string().regex(/^[a-zA-Z0-9_-]+$/) }),
});

export async function uploadPetAvatar(file: File) {
  const body = new FormData();
  body.append("file", file);
  body.append("purpose", "AVATAR_PET");
  const { data } = await axiosClient.post<unknown>("/api/media/images", body);
  return imageResponse.parse(data).data.fileId;
}
