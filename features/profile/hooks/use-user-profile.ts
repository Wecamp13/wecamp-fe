import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useAuthStore } from "@/stores/use-auth-store";
import profileUserApi from "../api/profile-user.api";
import {
  ChangePasswordFormValues,
  UpdateProfileFormValues,
} from "../schemas/profile-user.schemas";

const PROFILE_QUERY_KEY = ["user-profile"];

const useUserProfile = () => {
  const queryClient = useQueryClient();

  // GET /api/profile
  const useGetProfile = () => {
    return useQuery({
      queryKey: PROFILE_QUERY_KEY,
      queryFn: profileUserApi.getProfile,
      select: (response) => response.data,
    });
  };

  // PATCH /api/profile
  const useUpdateProfile = () => {
    return useMutation({
      mutationFn: (payload: UpdateProfileFormValues) =>
        profileUserApi.updateProfile(payload),
      onSuccess: (response) => {
        queryClient.setQueryData(PROFILE_QUERY_KEY, response);

        const updatedUser = response.data;

        useAuthStore
          .getState()
          .setAuthenticated(updatedUser, updatedUser.roles);
      },
    });
  };

  // PATCH /api/profile/change-password
  const useChangePassword = () => {
    return useMutation({
      mutationFn: (payload: ChangePasswordFormValues) =>
        profileUserApi.changePassword(payload),
      onSuccess: () => {
        queryClient.invalidateQueries({
          queryKey: PROFILE_QUERY_KEY,
        });
      },
    });
  };

  return {
    useGetProfile,
    useUpdateProfile,
    useChangePassword,
  };
};

export default useUserProfile;
