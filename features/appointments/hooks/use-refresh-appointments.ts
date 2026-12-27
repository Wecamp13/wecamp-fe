import { useQueryClient } from "@tanstack/react-query";

import { notificationQueryKeys } from "@/features/notifications/hooks/notification-query-keys";

// Call after every request that changes an appointment, and when one is refused
// because somebody else changed it first: the server creates notifications for
// status changes, so the bell and the lists are out of date together with the
// appointment.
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
