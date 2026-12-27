import { createSearchSession } from "@/lib/search-session";

export const vaccinationSearch = createSearchSession("petcare:vaccination-search:");

export function bindVaccinationSearch(userId: string) {
  if (vaccinationSearch.read("owner") !== userId) {
    vaccinationSearch.clear();
    vaccinationSearch.remember("owner", userId);
  }
}
