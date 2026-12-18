import { useMutation } from "@tanstack/react-query";

import { MediaApi } from "../api/media.api";
import { UploadImageRequest } from "../types/media.types";

export default function useMedia() {
  const useImageUpload = () =>
    useMutation({
      mutationFn: (data: UploadImageRequest) => MediaApi.uploadImage(data),
    });

  return {
    useImageUpload,
  };
}
