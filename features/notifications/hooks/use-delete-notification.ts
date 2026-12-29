"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type RefObject,
} from "react";

import { toast } from "@/components/ui/toast";
import { ApiError } from "@/lib/errors";
import { useAuthStore } from "@/stores/use-auth-store";
import { deleteNotification } from "../api/notification.api";
import type {
  Notification,
  NotificationListData,
} from "../types/notification.types";
import { getDeleteButtonId } from "../utils/get-delete-button-id";
import { getFailureReason } from "../utils/send-failure";
import { notificationQueryKeys } from "./notification-query-keys";

interface Confirmation {
  notification: Notification;
  // Kept once closed, because the dialog still shows it while it fades out.
  stage: "asking" | "deleting" | "closed";
}

function isAlreadyDeleted(error: unknown): boolean {
  return error instanceof ApiError && error.statusCode === 404;
}

function withoutNotification(
  list: NotificationListData | undefined,
  id: string,
): NotificationListData | undefined {
  if (!list?.items.some((item) => item.id === id)) return list;

  const total = list.meta.total - 1;
  return {
    ...list,
    items: list.items.filter((item) => item.id !== id),
    meta: {
      ...list.meta,
      total,
      total_pages: Math.ceil(total / list.meta.limit),
    },
  };
}

// Asks before deleting, and sends one request per confirmation.
export function useDeleteNotification({
  viewerId,
  listRef,
}: {
  viewerId: string;
  // Takes the focus when the row it came from is gone.
  listRef: RefObject<HTMLElement | null>;
}) {
  const t = useTranslations("notifications.delete");
  const queryClient = useQueryClient();
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  // A second click can arrive before the button is drawn as disabled.
  const isConfirmed = useRef(false);

  // Next.js keeps this page alive after leaving it, so the dialog would still be
  // open on the way back.
  useEffect(
    () => () =>
      setConfirmation((current) => current && { ...current, stage: "closed" }),
    [],
  );

  // These callbacks also run when the user has left the page meanwhile.
  const { mutate } = useMutation({
    mutationFn: ({ id }: Notification) => deleteNotification(id),
    retry: false,
    // By default a deletion confirmed without a connection waits, and leaves by
    // itself later, when the user may be elsewhere or signed out.
    networkMode: "always",
    onSettled: (_data, error, { id }) => {
      const isGone = !error || isAlreadyDeleted(error);

      if (isGone) {
        // The server has confirmed it, so the row leaves even if the refresh
        // below fails.
        queryClient.setQueriesData<NotificationListData>(
          { queryKey: notificationQueryKeys.lists(viewerId) },
          (list) => withoutNotification(list, id),
        );
      }
      // Otherwise the details page would first show what it remembers.
      queryClient.removeQueries({
        queryKey: notificationQueryKeys.detail(viewerId, id),
      });
      // Also after a failure: the request may have reached the server.
      void queryClient.invalidateQueries({
        queryKey: notificationQueryKeys.all,
      });

      setConfirmation((current) =>
        current?.notification.id === id
          ? { ...current, stage: "closed" }
          : current,
      );

      // The result is not meant for whoever has signed in since.
      if (useAuthStore.getState().user?.id !== viewerId) return;

      toast.add({
        type: !error ? "success" : isGone ? "info" : "error",
        description: !error
          ? t("success")
          : isGone
            ? t("already_deleted")
            : t(`errors.${getFailureReason(error)}`),
        priority: "high",
      });
    },
  });

  // Stable, because the table remounts every row when a column changes.
  const askToDelete = useCallback((notification: Notification) => {
    isConfirmed.current = false;
    setConfirmation({ notification, stage: "asking" });
  }, []);

  function confirm() {
    // The dialog can still be clicked while it fades out.
    if (confirmation?.stage !== "asking" || isConfirmed.current) return;
    isConfirmed.current = true;
    setConfirmation({ ...confirmation, stage: "deleting" });
    mutate(confirmation.notification);
  }

  return {
    askToDelete,
    dialogProps: {
      notification: confirmation?.notification ?? null,
      open: confirmation !== null && confirmation.stage !== "closed",
      isDeleting: confirmation?.stage === "deleting",
      onCancel: () =>
        setConfirmation((current) =>
          current?.stage === "asking"
            ? { ...current, stage: "closed" }
            : current,
        ),
      onConfirm: confirm,
      finalFocus: () => {
        const id = confirmation?.notification.id;
        // A deleted row is already gone here: it leaves the list in the same
        // update that closes the dialog.
        const button = id && document.getElementById(getDeleteButtonId(id));
        if (button) return button;

        // Returning the list would focus its first link instead, and pressing
        // Enter once more would open that notification.
        listRef.current?.focus({ preventScroll: true });
        return false;
      },
    },
  };
}
