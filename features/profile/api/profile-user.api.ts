import axiosClient from "@/api/axios-client";
import {
  ChangePasswordResponse,
  UpdateProfileResponse,
  UserProfileResponse,
} from "../types/profile-user.types";
import {
  ChangePasswordFormValues,
  UpdateProfileFormValues,
} from "../schemas/profile-user.schemas";

const profileUserApi = {
  getProfile: async (): Promise<UserProfileResponse> => {
    const response = await axiosClient.get<UserProfileResponse>("/api/profile");
    return response.data;
  },

  updateProfile: async (
    payload: UpdateProfileFormValues
  ): Promise<UpdateProfileResponse> => {
    const response = await axiosClient.patch<UpdateProfileResponse>(
      "/api/profile",
      payload
    );
    return response.data;
  },

  changePassword: async (
    payload: ChangePasswordFormValues
  ): Promise<ChangePasswordResponse> => {
    const response = await axiosClient.patch<ChangePasswordResponse>(
      "/api/profile/change-password",
      payload
    );
    return response.data;
  },
};

export default profileUserApi;
