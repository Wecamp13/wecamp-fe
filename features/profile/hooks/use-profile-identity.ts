import { useQuery } from "@tanstack/react-query";
import { ApiError } from "@/lib/errors";
import { AuthService } from "@/api/auth-service";
import { getProfileIdentity } from "../api/profile.api";

export function useProfileIdentity() {
  return useQuery({
    queryKey: ["profile", "identity"],
    queryFn: ({ signal }) => getProfileIdentity(signal),
    enabled: !!AuthService.getAccessToken(),
    gcTime: 0,
    staleTime: 0,
    refetchOnWindowFocus: true,
    retry: (count, error) =>
      count < 1 && error instanceof ApiError && error.statusCode >= 500,
  });
}
