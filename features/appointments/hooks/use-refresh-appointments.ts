import { useQueryClient } from "@tanstack/react-query";

import { notificationQueryKeys } from "@/features/notifications/hooks/notification-query-keys";

// Call after every request that changes an appointment, and when one is refused
// because somebody else changed it first. The notification for an action usually
// goes to someone else: refetching here picks up what has already reached the
// viewer, such as the notification about the change that came first.
export function useRefreshAppointments(userId: string) {
  const queryClient = useQueryClient();

  return () => {
    // Not part of the returned promise: a slow or failing notification request
    // must not keep the appointment's buttons disabled.
    void queryClient.invalidateQueries({ queryKey: notificationQueryKeys.all });

    return queryClient.invalidateQueries({
      queryKey: ["appointments", userId],
    });
  };
}
