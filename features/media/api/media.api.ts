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
