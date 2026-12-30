"use client";

import { Send } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { useEffect, useEffectEvent, useRef } from "react";

import { DataTable } from "@/components/table/DataTable";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { PortalKey } from "@/lib/portal";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/stores/use-auth-store";
import { useDeleteNotification } from "../hooks/use-delete-notification";
import { useMarkAllNotificationsRead } from "../hooks/use-mark-notifications-read";
import { useNotificationCenterState } from "../hooks/use-notification-center-state";
import { useNotificationColumns } from "../hooks/use-notification-columns";
import {
  useNotificationList,
  useUnreadNotificationCount,
} from "../hooks/use-notifications";
import { NOTIFICATION_CENTER_PATHS } from "../utils/get-notification-center-path";
import { DeleteNotificationDialog } from "./DeleteNotificationDialog";

export function NotificationCenter({ portal }: { portal: PortalKey }) {
  const t = useTranslations("notifications");
  const userId = useAuthStore((state) => state.user?.id);
  const isCustomer = portal === "customer";

  return (
    <div className={cn("w-full min-w-0 space-y-5", !isCustomer && "p-3")}>
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 flex-1 basis-64">
          <h1
            className={
              isCustomer
                ? "text-[2rem] leading-10 font-bold"
                : "text-xl font-bold text-primary sm:text-2xl"
            }
          >
            {t("title")}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {t(
              portal === "admin"
                ? "center.admin_description"
                : "center.description"
            )}
          </p>
        </div>
        {!isCustomer && (
          <Link
            href={`${NOTIFICATION_CENTER_PATHS[portal]}/create`}
            className={buttonVariants({ className: "h-11" })}
          >
            <Send aria-hidden="true" />
            {t(portal === "admin" ? "send.title" : "clinic_send.title")}
          </Link>
        )}
      </header>
      {userId ? (
        // The key drops the previous account's rows when another one signs in.
        <NotificationList key={userId} userId={userId} portal={portal} />
      ) : (
        <ListSkeleton />
      )}
    </div>
  );
}

function NotificationList({
  userId,
  portal,
}: {
  userId: string;
  portal: PortalKey;
}) {
  const t = useTranslations("notifications");
  // Only the admin portal shows the whole system. An ADMIN who is also a
  // customer still sees just their own notifications in the customer portal.
  const showsEveryone = portal === "admin";
  const centerPath = NOTIFICATION_CENTER_PATHS[portal];
  const { page, limit, unreadOnly, setPage, setLimit, setUnreadOnly } =
    useNotificationCenterState(centerPath);
  const { data, isPlaceholderData, isError, isFetching, refetch } =
    useNotificationList(userId, {
      page,
      limit,
      ...(unreadOnly && { is_read: false }),
      ...(!showsEveryone && { user_id: userId }),
    });
  // The viewer's own count, because that is all "mark all" can change.
  const { data: ownUnread = 0 } = useUnreadNotificationCount(userId);
  const markAllRead = useMarkAllNotificationsRead();
  const resultsRef = useRef<HTMLDivElement>(null);
  const { askToDelete, dialogProps } = useDeleteNotification({
    viewerId: userId,
    listRef: resultsRef,
  });
  const columns = useNotificationColumns({
    viewerId: userId,
    centerPath,
    showRecipient: showsEveryone,
    onDelete: showsEveryone ? askToDelete : undefined,
  });

  // Deleting, or marking as read under the unread filter, can empty the last page.
  const lastPage = Math.max(1, data?.meta.total_pages ?? 1);
  const outOfRange = Boolean(data && !isPlaceholderData && page > lastPage);
  // An answer remembered from before may be out of date, so wait for the new one.
  const shouldLeavePage = outOfRange && !isFetching;
  const moveToPage = useEffectEvent((target: number) => setPage(target, true));
  useEffect(() => {
    if (shouldLeavePage) moveToPage(lastPage);
  }, [shouldLeavePage, lastPage]);

  // A notification that leaves the list takes keyboard focus with it.
  const focusWasInside = useRef(false);
  useEffect(() => {
    const results = resultsRef.current;
    if (focusWasInside.current && !results?.contains(document.activeElement)) {
      results?.focus({ preventScroll: true });
    }
  }, [data]);

  // Every row was deleted here, and the next ones have to move up.
  const awaitsRows = Boolean(
    data && !isPlaceholderData && !data.items.length && data.meta.total
  );

  // The rows kept from an emptied page say nothing about the next one.
  const isLoading =
    outOfRange ||
    (awaitsRows && isFetching) ||
    (!data && !isError) ||
    (isPlaceholderData && !data?.items.length);

  function renderResults() {
    if (isLoading) return <ListSkeleton />;

    if (!data || awaitsRows) {
      return (
        <div
          role="alert"
          className="space-y-4 rounded-lg border bg-card p-8 text-center"
        >
          <p>{t(showsEveryone ? "center.admin_load_error" : "load_error")}</p>
          <Button
            type="button"
            className="min-h-11"
            disabled={isFetching}
            onClick={() => void refetch()}
          >
            {t("retry")}
          </Button>
        </div>
      );
    }

    if (!data.items.length) {
      return (
        <p className="rounded-lg border bg-card p-8 text-center">
          {t(
            showsEveryone
              ? unreadOnly
                ? "center.admin_empty_unread"
                : "center.admin_empty"
              : unreadOnly
              ? "center.empty_unread"
              : "empty"
          )}
        </p>
      );
    }

    return (
      // The shared table keeps every cell on one line and scrolls sideways;
      // messages have to wrap instead.
      <div className="[&_table]:w-full [&_td]:whitespace-normal [&_td]:[overflow-wrap:anywhere] [&_td:has(article)]:p-0">
        <DataTable
          columns={columns}
          data={data.items}
          page={page}
          limit={limit}
          total={data.meta.total}
          loading={isPlaceholderData}
          onPageChange={setPage}
          onLimitChange={setLimit}
          allowAdd={false}
          allowDelete={false}
        />
      </div>
    );
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="group"
          aria-label={t("center.filter_label")}
          className="flex gap-2"
        >
          {[false, true].map((unread) => (
            <Button
              key={String(unread)}
              type="button"
              variant={unread === unreadOnly ? "default" : "outline"}
              className="h-11"
              aria-pressed={unread === unreadOnly}
              onClick={() => setUnreadOnly(unread)}
            >
              {t(unread ? "unread" : "center.all")}
            </Button>
          ))}
        </div>
        <Button
          type="button"
          variant="outline"
          className="h-11 border-primary text-primary hover:bg-secondary hover:text-primary aria-disabled:pointer-events-none aria-disabled:opacity-50 dark:border-primary dark:text-primary dark:hover:bg-primary/20"
          disabled={ownUnread === 0 || markAllRead.isPending}
          // Keeps keyboard focus here once everything is read.
          focusableWhenDisabled
          onClick={() => markAllRead.mutate()}
        >
          {t(showsEveryone ? "center.mark_mine_read" : "mark_all_read")}
        </Button>
      </div>
      <p role="status" className="sr-only">
        {isLoading || isPlaceholderData
          ? t("loading")
          : data && t("center.total", { count: data.meta.total })}
      </p>
      <div
        ref={resultsRef}
        tabIndex={-1}
        aria-busy={isLoading || isPlaceholderData}
        className="rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring"
        onFocus={(event) => {
          // React also reports focus in the page size menu, which is rendered
          // outside this element.
          focusWasInside.current = event.currentTarget.contains(event.target);
        }}
        onBlur={() => {
          focusWasInside.current = false;
        }}
      >
        {renderResults()}
      </div>
      {/* Outside the table, where it would go away together with the row. */}
      <DeleteNotificationDialog {...dialogProps} />
    </>
  );
}

function ListSkeleton() {
  return (
    <div aria-hidden="true" className="divide-y rounded-lg border bg-card">
      {[0, 1, 2, 3].map((row) => (
        <div key={row} className="space-y-2 px-4 py-4">
          <Skeleton className="h-4 w-1/3" />
          <Skeleton className="h-3 w-full" />
          <Skeleton className="h-3 w-1/4" />
        </div>
      ))}
    </div>
  );
}
