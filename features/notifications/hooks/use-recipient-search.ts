"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";

import userApi from "@/features/users/api/user.api";
import { USER_QUERY_KEY } from "@/features/users/hooks/use-user";

const PAGE_SIZE = 10;

export interface RecipientSearch {
  full_name: string;
  email: string;
  page: number;
}

export function useRecipientSearch({
  full_name,
  email,
  page,
}: RecipientSearch) {
  const params = {
    page,
    limit: PAGE_SIZE,
    // Unique, so nobody is repeated or skipped between two pages.
    sort_by: "email",
    sort_order: "ASC",
    ...(full_name && { full_name }),
    ...(email && { email }),
  };

  return useQuery({
    queryKey: [...USER_QUERY_KEY, "recipients", params],
    queryFn: ({ signal }) =>
      userApi.list(params, { signal, skipErrorToast: true }),
    select: (response) => response.data,
    placeholderData: keepPreviousData,
  });
}
