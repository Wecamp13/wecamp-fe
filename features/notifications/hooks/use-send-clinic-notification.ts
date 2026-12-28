"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { ApiError } from "@/lib/errors";
import { sendClinicNotification } from "../api/notification.api";
import type { SendClinicNotificationValues } from "../schemas/send-clinic-notification.schema";
import { notificationQueryKeys } from "./notification-query-keys";
import { ASSIGNED_CLINICS_KEY } from "./use-sender-clinics";

// Resolves with the number of customers who were notified.
export function useSendClinicNotification() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ clinic, title, message }: SendClinicNotificationValues) =>
      sendClinicNotification(clinic.id, { title, message }),
    // Every request that arrives sends again.
    retry: false,
    // By default a notification confirmed without a connection waits, and leaves
    // by itself later, when the user may be elsewhere or signed out.
    networkMode: "always",
    onError: (error) => {
      // The clinic is gone, not assigned any more, or inactive, which the list
      // of clinics does not show yet.
      if (error instanceof ApiError && [404, 422].includes(error.statusCode)) {
        void queryClient.invalidateQueries({ queryKey: ASSIGNED_CLINICS_KEY });
      }
    },
    // The sender may also be a customer of the clinic. Also after a failure,
    // because a request that got no answer may still have been carried out.
    onSettled: () => {
      void queryClient.invalidateQueries({
        queryKey: notificationQueryKeys.all,
      });
    },
  });
}
