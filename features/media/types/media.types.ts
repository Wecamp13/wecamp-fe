import { DataResponse } from "@/types/response/data-response.type";

export type MediaPurpose = "AVATAR" | "CLINIC_IMAGE" | "AVATAR_PET";

export interface UploadImageRequest {
  file: File;
  purpose: MediaPurpose;
}

export interface UploadedImage {
  url: string;
  fileId: string | null;
  filePath: string | null;
  name: string | null;
  size: number | null;
  width: number | null;
  height: number | null;
  fileType: string | null;
}

export type UploadImageResponse = DataResponse<UploadedImage>;
