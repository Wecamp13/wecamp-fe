import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { z } from "zod";
import { clearAdminPetSearch, readAdminPetSearch, rememberAdminPetSearch } from "@/lib/admin-pet-search-session";
import { adminPetFilterSchema, defaultFilters, type PetFilters } from "../schemas/admin-pet-filter.schema";
import type { AdminPet } from "../types/pet.types";
import { petIdSchema } from "../schemas/pet.schema";

const pageSizes = [1, 10, 20, 25, 30, 40, 50];
type ListState = {
  page: number;
  limit: number;
  filters: PetFilters;
  ownerId?: string;
  searchKey?: string;
};

function readListState(search: string): ListState {
  const params = new URLSearchParams(search);
  const rawPage = params.get("page") ?? "";
  const page = /^\d+$/.test(rawPage) ? Number(rawPage) : 1;
  const limit = Number(params.get("limit"));
  const species = params.get("species")?.trim() || "";
  const knownSpecies = adminPetFilterSchema.shape.species.safeParse(species);
  return {
    page: page >= 1 && page <= Math.floor(Number.MAX_SAFE_INTEGER / 100) ? page : 1,
    limit: pageSizes.includes(limit) ? limit : 10,
    filters: {
      ...defaultFilters,
      species: knownSpecies.success ? knownSpecies.data : "Other",
      other: knownSpecies.success ? "" : species,
      gender: adminPetFilterSchema.shape.gender.safeParse(params.get("gender")).data ?? "",
      sort_by: adminPetFilterSchema.shape.sort_by.safeParse(params.get("sort_by")).data ?? defaultFilters.sort_by,
      sort_order: adminPetFilterSchema.shape.sort_order.safeParse(params.get("sort_order")).data ?? defaultFilters.sort_order,
    },
    ownerId: petIdSchema.safeParse(params.get("owner_user_id")).data,
    searchKey: z.uuid().safeParse(params.get("searchKey")).data,
  };
}

function serialize({ page, limit, filters, ownerId, searchKey }: ListState) {
  const params = new URLSearchParams();
  if (page !== 1) params.set("page", String(page));
  if (limit !== 10) params.set("limit", String(limit));
  if (filters.species) params.set("species", filters.species === "Other" && filters.other ? filters.other : filters.species);
  if (filters.gender) params.set("gender", filters.gender);
  if (filters.sort_by !== defaultFilters.sort_by) params.set("sort_by", filters.sort_by);
  if (filters.sort_order !== defaultFilters.sort_order) params.set("sort_order", filters.sort_order);
  if (ownerId) params.set("owner_user_id", ownerId);
  if (searchKey) params.set("searchKey", searchKey);
  const query = params.toString();
  return query ? "?" + query : "";
}

export function adminPetListSuffix(search: string) {
  return serialize(readListState(search));
}

let activeUser: string | undefined;

export function useAdminPetListState(userId: string) {
  const router = useRouter();
  const params = useSearchParams();
  const state = readListState(params.toString());
  const search = state.searchKey ? readAdminPetSearch(userId + ":search:" + state.searchKey) : undefined;
  const ownerName = state.ownerId ? readAdminPetSearch(userId + ":owner:" + state.ownerId) : undefined;

  useEffect(() => {
    if (activeUser && activeUser !== userId) clearAdminPetSearch();
    activeUser = userId;
  }, [userId]);

  function navigate(next: ListState, replace = false) {
    const suffix = serialize(next);
    if (suffix === serialize(state)) return;
    const href = "/admin/pets" + suffix;
    if (replace) router.replace(href, { scroll: false });
    else router.push(href, { scroll: false });
  }

  function apply(filters: PetFilters, owner?: AdminPet["owner"]) {
    let searchKey = state.searchKey;
    if (!filters.search) {
      searchKey = undefined;
    } else if (filters.search !== search) {
      searchKey = window.crypto.randomUUID();
      rememberAdminPetSearch(userId + ":search:" + searchKey, filters.search);
    }
    if (owner?.full_name && (owner.id !== state.ownerId || owner.full_name !== ownerName)) {
      rememberAdminPetSearch(userId + ":owner:" + owner.id, owner.full_name);
    }
    navigate({ ...state, page: 1, filters, ownerId: owner?.id, searchKey });
  }

  return {
    ...state,
    filters: { ...state.filters, search: search ?? "" },
    owner: state.ownerId ? { id: state.ownerId, full_name: ownerName ?? "" } : undefined,
    missingSearch: Boolean(state.searchKey && !search),
    suffix: serialize(state),
    apply,
    setPage: (page: number, replace = false) => navigate({ ...state, page }, replace),
    setLimit: (limit: number) => navigate({ ...state, page: 1, limit }),
  };
}
