import { useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { areas } from "../constants/vaccination.constants";
import { defaults, listStateSchema } from "../schemas/vaccination-filter.schema";
import type { Area, Filters, ListParams, ListState } from "../types/vaccination.types";
import { vaccinationSearch } from "../utils/vaccination-search-session";

export function vaccinationHref(area: Area, state: ListState, id?: string) {
  const params = new URLSearchParams();
  for (const key of Object.keys(state) as (keyof ListState)[]) {
    const value = state[key];
    if (value && value !== defaults[key]) params.set(key, String(value));
  }
  const path = "/" + area + "/vaccinations" + (id ? "/" + id : "");
  return params.size ? path + "?" + params : path;
}

export function useVaccinationListState(area: Area, userId: string) {
  const router = useRouter();
  const raw = useSearchParams().toString();
  const state = listStateSchema.parse(Object.fromEntries(new URLSearchParams(raw)));
  const scope = areas[area].scope;
  const prefix = userId + ":" + scope + ":";
  const { page, limit, source, from_date, to_date, sort_by, sort_order, pet_id, clinic_id, searchKey } = state;
  const search = searchKey ? vaccinationSearch.read(prefix + searchKey) ?? "" : "";
  const filters = { search, source, from_date, to_date, sort_by, sort_order };
  const params: ListParams = {
    scope, page, limit, sort_by, sort_order, pet_id, clinic_id,
    ...(search && { search }),
    ...(source && { source }),
    ...(from_date && { from_date }),
    ...(to_date && { to_date }),
  };

  const href = vaccinationHref(area, state);
  useEffect(() => {
    if (href.split("?")[1] !== (raw || undefined)) {
      router.replace(href, { scroll: false });
    }
  }, [href, raw, router]);

  function navigate(next: ListState) {
    const target = vaccinationHref(area, next);
    if (target !== href) router.push(target, { scroll: false });
  }

  function apply({ search: term, ...values }: Filters) {
    let key = searchKey;
    if (!term) key = undefined;
    else if (term !== search) {
      key = crypto.randomUUID();
      vaccinationSearch.remember(prefix + key, term);
    }
    navigate({ ...state, ...values, searchKey: key, page: 1 });
  }

  function filterBy(field: "pet_id" | "clinic_id", item?: { id: string; name: string }) {
    if (item) vaccinationSearch.remember(prefix + field + item.id, item.name);
    navigate({ ...state, [field]: item?.id, page: 1 });
  }

  return {
    state, params, filters, apply, filterBy, href,
    missingSearch: Boolean(searchKey && !search),
    petName: pet_id && vaccinationSearch.read(prefix + "pet_id" + pet_id),
    clinicName: clinic_id && vaccinationSearch.read(prefix + "clinic_id" + clinic_id),
    clear: () => navigate(defaults),
    setPage: (page: number) => navigate({ ...state, page }),
    setLimit: (limit: number) => navigate({ ...state, limit, page: 1 }),
  };
}

export type VaccinationListState = ReturnType<typeof useVaccinationListState>;
