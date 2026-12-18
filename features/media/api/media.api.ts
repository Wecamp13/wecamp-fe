import { z } from "zod";
import type { AxiosResponse } from "axios";

import axiosClient from "@/api/axios-client";
import { UploadImageRequest, UploadImageResponse } from "../types/media.types";

export const MediaApi = {
  uploadImage: async ({
    file,
    purpose,
  }: UploadImageRequest): Promise<AxiosResponse<UploadImageResponse>> => {
    const formData = new FormData();

    formData.append("purpose", purpose);
    formData.append("file", file);

    return axiosClient.post<UploadImageResponse>("/api/media/images", formData);
  },
};

const imageResponse = z.object({
  code: z.literal(201),
  data: z.object({ fileId: z.string().regex(/^[a-zA-Z0-9_-]+$/) }),
});

export async function uploadPetAvatar(file: File) {
  const { data } = await MediaApi.uploadImage({ file, purpose: "AVATAR_PET" });
  return imageResponse.parse(data).data.fileId;
}
