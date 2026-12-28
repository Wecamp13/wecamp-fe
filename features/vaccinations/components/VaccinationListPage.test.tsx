import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, expect, it, vi } from "vitest";
import axiosClient from "@/api/axios-client";
import { AuthService } from "@/api/auth-service";
import { useAuthStore } from "@/stores/use-auth-store";
import en from "@/messages/en.json";
import vietnamese from "@/messages/vi.json";
import { vaccinationHref } from "../hooks/use-vaccination-list-state";
import { defaults, listStateSchema } from "../schemas/vaccination-filter.schema";
import { bindVaccinationSearch, vaccinationSearch } from "../utils/vaccination-search-session";
import type { Area } from "../types/vaccination.types";
import { VaccinationListPage } from "./VaccinationListPage";

const router = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));
vi.mock("next/navigation", () => ({
  useRouter: () => router,
  useSearchParams: () => new URLSearchParams(location.search),
}));
vi.mock("@/api/axios-client", () => ({ default: { get: vi.fn() } }));
const get = vi.mocked(axiosClient.get);
const record = {
  id: crypto.randomUUID(), vaccine_name: "DHPP", source: "CLINIC_RECORDED",
  administered_at: "2026-01-01", next_due_at: null, administering_clinic_name: null,
  recorded_by_clinic: { id: crypto.randomUUID(), name: "Happy Clinic" },
  pet: { id: crypto.randomUUID(), name: "Mít", species: "Dog", avatar_url: null },
};
const meta = { page: 1, limit: 10, total: 1, total_pages: 1 };

function show(area: Area, href = "/", locale = "en") {
  history.replaceState(null, "", href);
  const roles = ["ADMIN", "CLINIC_ADMIN", "CUSTOMER"] as const;
  useAuthStore.getState().setSession({
    id: "viewer", email: "", full_name: "", phone: "", avatar_url: null,
    created_at: "", updated_at: "", roles: [...roles],
  }, [...roles]);
  render(
    <NextIntlClientProvider locale={locale} messages={locale === "vi" ? vietnamese : en} timeZone="UTC">
      <QueryClientProvider client={new QueryClient()}>
        <VaccinationListPage area={area} />
      </QueryClientProvider>
    </NextIntlClientProvider>,
  );
}

afterEach(() => {
  cleanup();
  vaccinationSearch.clear();
  vi.restoreAllMocks();
  vi.clearAllMocks();
});

it.each([
  ["admin", "all"], ["clinic-admin", "clinic"], ["customer", "mine"],
] as const)("uses route permissions for %s and filters by record IDs", async (area, scope) => {
  get.mockResolvedValue({ data: { data: { items: [record], meta } } });
  show(area, "/?scope=bad&page=-1&from_date=bad");
  fireEvent.click(await screen.findByText("Mít"));
  expect(get).toHaveBeenCalledWith("/api/vaccinations", expect.objectContaining({
    params: expect.objectContaining({ scope, page: 1, limit: 10, sort_by: "administered_at" }),
  }));
  expect(router.push.mock.calls[0][0]).toBe("/" + area + "/vaccinations?pet_id=" + record.pet.id);
  fireEvent.click(screen.getByText("Happy Clinic"));
  expect(router.push.mock.calls[1][0]).toContain("clinic_id=" + record.recorded_by_clinic.id);
  expect(screen.getByText("DHPP").closest("a,button")).toBeNull();
  const labels = en.vaccinations;
  expect(screen.getAllByRole("columnheader").map((header) => header.textContent)).toEqual([
    labels.pet, labels.vaccine_name, labels.administered_at, labels.next_due_at, labels.clinic, labels.details.view,
  ]);
  const details = screen.getByRole("link", { name: /DHPP/ });
  expect(details.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  expect(details).toHaveAttribute("href", vaccinationHref(area, defaults, record.id));
});

it("preserves the filtered page in the details link without exposing the search term", async () => {
  const key = crypto.randomUUID();
  vaccinationSearch.remember("viewer:mine:" + key, "Coco");
  const suffix = "?page=2&source=CLINIC_RECORDED&sort_by=vaccine_name&searchKey=" + key;
  get.mockResolvedValue({ data: { data: {
    items: [record], meta: { ...meta, page: 2, total: 11, total_pages: 2 },
  } } });
  show("customer", "/" + suffix);
  const link = await screen.findByRole("link", { name: /DHPP/ });
  expect(link).toHaveAttribute("href", "/customer/vaccinations/" + record.id + suffix);
});

it("restores a private search on return and isolates scopes", async () => {
  get.mockResolvedValue({ data: { data: { items: [], meta: { ...meta, total: 0, total_pages: 0 } } } });
  show("admin");
  await screen.findByText(en.vaccinations.empty);
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "Coco" } });
  fireEvent.click(screen.getByText(en.vaccinations.apply));
  await waitFor(() => expect(router.push).toHaveBeenCalled());
  const href = router.push.mock.calls[0][0];
  expect(href).toContain("searchKey=");
  expect(href).not.toContain("Coco");
  cleanup();
  show("admin", href);
  expect(screen.getByRole("searchbox")).toHaveValue("Coco");
  await screen.findByText(en.vaccinations.none);
  cleanup();
  show("customer", href, "vi");
  expect(screen.getByRole("searchbox")).toHaveValue("");
  await screen.findByText(vietnamese.vaccinations.expiredSearch);
});

it("reports malformed responses and can retry", async () => {
  get.mockResolvedValueOnce({ data: { data: { items: [] } } })
    .mockResolvedValueOnce({ data: { data: { items: [record], meta } } });
  show("customer");
  fireEvent.click(await screen.findByText(en.vaccinations.retry));
  await screen.findByText("DHPP");
});

it("clears fallback searches on account change and logout", () => {
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("blocked"); });
  bindVaccinationSearch("one");
  vaccinationSearch.remember("key", "Coco");
  expect(vaccinationSearch.read("key")).toBe("Coco");
  bindVaccinationSearch("two");
  expect(vaccinationSearch.read("key")).toBeUndefined();
  vaccinationSearch.remember("key", "Mít");
  AuthService.clearTokens();
  expect(vaccinationSearch.read("key")).toBeUndefined();
});

it("normalizes dates and restores paging when opening a detail URL", () => {
  const state = listStateSchema.parse({ page: "3", limit: "20", from_date: "2026-03-01", to_date: "2026-01-01" });
  expect(vaccinationHref("admin", state, record.id)).toBe("/admin/vaccinations/" + record.id + "?page=3&limit=20");
});
