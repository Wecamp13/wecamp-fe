"use client";

import { useRouter, useSearchParams } from "next/navigation";

// The page sizes offered by the shared table.
const PAGE_SIZES = [1, 10, 20, 25, 30, 40, 50];
const DEFAULT_LIMIT = 10;
// The API refuses larger pages.
const MAX_PAGE = Math.floor(Number.MAX_SAFE_INTEGER / 100);

interface CenterState {
  page: number;
  limit: number;
  unreadOnly: boolean;
}

function readState(params: { get(name: string): string | null }): CenterState {
  const rawPage = params.get("page") ?? "";
  const page = /^\d+$/.test(rawPage) ? Number(rawPage) : 1;
  const limit = Number(params.get("limit"));

  return {
    page: page >= 1 && page <= MAX_PAGE ? page : 1,
    limit: PAGE_SIZES.includes(limit) ? limit : DEFAULT_LIMIT,
    unreadOnly: params.get("is_read") === "false",
  };
}

function serialize({ page, limit, unreadOnly }: CenterState): string {
  const params = new URLSearchParams();
  if (unreadOnly) params.set("is_read", "false");
  if (page !== 1) params.set("page", String(page));
  if (limit !== DEFAULT_LIMIT) params.set("limit", String(limit));
  const query = params.toString();
  return query ? `?${query}` : "";
}

// Page, page size and filter live in the address, so going back from the
// details returns to the same place in the list.
export function useNotificationCenterState(path: string) {
  const router = useRouter();
  const state = readState(useSearchParams());

  function navigate(change: Partial<CenterState>, replace = false) {
    const query = serialize({ ...state, ...change });
    if (query === serialize(state)) return;
    router[replace ? "replace" : "push"](path + query, { scroll: false });
  }

  return {
    ...state,
    setPage: (page: number, replace = false) => navigate({ page }, replace),
    setLimit: (limit: number) => navigate({ page: 1, limit }),
    setUnreadOnly: (unreadOnly: boolean) => navigate({ page: 1, unreadOnly }),
  };
}
