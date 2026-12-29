"use client";

import { useRouter, useSearchParams } from "next/navigation";

import type { MedicalRecordArea } from "@/features/medical-records/types/medical-record.types";

// The page sizes offered by the shared table.
const PAGE_SIZES = [1, 10, 20, 25, 30, 40, 50];
const DEFAULT_LIMIT = 10;
const MAX_PAGE = Math.floor(Number.MAX_SAFE_INTEGER / 100);

// Page and page size live in the address, and the details link carries them, so
// going back returns to the same place in the list.
export function usePrescriptionListState(area: MedicalRecordArea) {
  const router = useRouter();
  const params = useSearchParams();
  const path = `/${area}/prescriptions`;

  const rawPage = params.get("page") ?? "";
  const parsedPage = /^\d+$/.test(rawPage) ? Number(rawPage) : 1;
  const page = parsedPage >= 1 && parsedPage <= MAX_PAGE ? parsedPage : 1;
  const parsedLimit = Number(params.get("limit"));
  const limit = PAGE_SIZES.includes(parsedLimit) ? parsedLimit : DEFAULT_LIMIT;

  function href(target: { page: number; limit: number }, id?: string) {
    const query = new URLSearchParams();
    if (target.page !== 1) query.set("page", String(target.page));
    if (target.limit !== DEFAULT_LIMIT) {
      query.set("limit", String(target.limit));
    }
    const suffix = query.size ? `?${query}` : "";
    return `${path}${id ? `/${id}` : ""}${suffix}`;
  }

  return {
    page,
    limit,
    listHref: href({ page, limit }),
    detailHref: (id: string) => href({ page, limit }, id),
    setPage: (next: number, replace = false) =>
      router[replace ? "replace" : "push"](href({ page: next, limit }), {
        scroll: false,
      }),
    setLimit: (next: number) =>
      router.push(href({ page: 1, limit: next }), { scroll: false }),
  };
}
