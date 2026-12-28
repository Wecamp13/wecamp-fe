import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, expect, it, vi } from "vitest";
import axiosClient from "@/api/axios-client";
import queryClient from "@/api/query-client";
import { ApiError } from "@/lib/errors";
import en from "@/messages/en.json";
import vietnamese from "@/messages/vi.json";
import { PetDetails } from "./PetDetails";
import { PetListPagination } from "./PetListPagination";

vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn() }) }));
vi.mock("@/api/axios-client", () => ({ default: { get: vi.fn() } }));
vi.mock("@/features/profile/hooks/use-profile-identity", () => ({
  useProfileIdentity: () => ({ data: { id: "viewer", roles: ["CUSTOMER"] } }),
}));

const get = vi.mocked(axiosClient.get);
const pet = {
  id: crypto.randomUUID(), name: "Mít", species: "Dog", avatar_url: null,
  breed: null, gender: null, date_of_birth: null, weight: null, color: null, notes: null,
};
const shot = {
  id: crypto.randomUUID(), vaccine_name: "DHPP", administered_at: "2026-01-01", next_due_at: null,
  source: "CLINIC_RECORDED", administering_clinic_name: "East Branch",
  recorded_by_clinic: { id: crypto.randomUUID(), name: "Happy Pet" },
};
const meta = { page: 1, limit: 5, total: 6, total_pages: 2 };
const labels = en.pets.vaccinationHistory;
const response = (data: unknown) => ({ data: { code: 200, message: "OK", data } });

async function show(locale = "en") {
  const messages = locale === "vi" ? vietnamese : en;
  const client = new QueryClient({ defaultOptions: queryClient.getDefaultOptions() });
  const profile = (id: string) => (
    <NextIntlClientProvider locale={locale} messages={messages} timeZone="America/Los_Angeles">
      <QueryClientProvider client={client}>
        <PetDetails petId={id} />
      </QueryClientProvider>
    </NextIntlClientProvider>
  );
  get.mockResolvedValueOnce(response(pet));
  const { rerender } = render(profile(pet.id));
  const toggle = await screen.findByRole("button", { name: messages.pets.vaccinationHistory.title });
  expect(get).toHaveBeenCalledTimes(1);
  return { toggle, changePet: (id: string) => rerender(profile(id)) };
}

afterEach(() => {
  cleanup();
  get.mockReset();
});

it("loads only the selected pet on expansion and retains the page across toggles", async () => {
  const { toggle, changePet } = await show();
  get.mockResolvedValueOnce(response({ pet, items: [shot], meta }));
  fireEvent.click(toggle);
  await screen.findByText("DHPP");
  expect(get).toHaveBeenLastCalledWith(`/api/pets/${pet.id}/vaccinations`, {
    params: { page: 1, limit: 5, scope: "mine" }, signal: expect.any(AbortSignal),
  });
  expect(screen.getByText("East Branch")).toBeVisible();
  expect(screen.getByText(/Happy Pet/)).toBeVisible();
  expect(screen.getByText(/Jan 1, 2026/)).toBeVisible();
  expect(screen.getByRole("navigation", { name: labels.pagination.label })).toBeVisible();
  get.mockResolvedValueOnce(response({
    pet, items: [{ ...shot, vaccine_name: "Rabies" }], meta: { ...meta, page: 2 },
  }));
  fireEvent.click(screen.getByRole("button", { name: en.pets.pagination.next }));
  await screen.findByText("Rabies");
  expect(get).toHaveBeenLastCalledWith(`/api/pets/${pet.id}/vaccinations`, expect.objectContaining({
    params: { page: 2, limit: 5, scope: "mine" },
  }));
  fireEvent.click(toggle);
  expect(toggle).toHaveAttribute("aria-expanded", "false");
  fireEvent.click(toggle);
  await screen.findByText("Rabies");
  expect(get).toHaveBeenCalledTimes(3);

  const other = { ...pet, id: crypto.randomUUID(), name: "Milo" };
  get.mockResolvedValueOnce(response(other));
  changePet(other.id);
  await screen.findByRole("heading", { name: "Milo" });
  expect(screen.queryByText("Rabies")).toBeNull();
  expect(screen.getByRole("button", { name: labels.title })).toHaveAttribute("aria-expanded", "false");
});

it("renders the Vietnamese empty state for a valid empty history", async () => {
  const { toggle } = await show("vi");
  get.mockResolvedValueOnce(response({ pet, items: [], meta: { ...meta, total: 0, total_pages: 0 } }));
  fireEvent.click(toggle);
  await screen.findByText(vietnamese.pets.vaccinationHistory.empty);
  expect(screen.queryByRole("navigation")).toBeNull();
});

it.each([
  [400, labels.invalidRequest], [401, en.pets.sign_in_required],
  [403, labels.denied], [404, en.pets.details.not_found],
] as const)("handles HTTP %i inside the history panel", async (status, message) => {
  const { toggle } = await show();
  get.mockRejectedValueOnce(new ApiError("failure", status));
  fireEvent.click(toggle);
  expect(await screen.findByRole("alert")).toHaveTextContent(message);
  expect(screen.getByRole("heading", { name: pet.name })).toBeVisible();
  expect(screen.queryByText(en.pets.retry)).toBeNull();
});

it.each([
  { pet: { ...pet, id: crypto.randomUUID() }, items: [shot], meta },
  { pet, items: [] },
])("rejects invalid or mismatched responses and allows retry", async (data) => {
  const { toggle } = await show();
  get.mockResolvedValueOnce(response(data)).mockResolvedValueOnce(response({ pet, items: [shot], meta }));
  fireEvent.click(toggle);
  expect(await screen.findByRole("alert")).toHaveTextContent(labels.invalid);
  expect(screen.queryByText("DHPP")).toBeNull();
  expect(screen.queryByText(labels.empty)).toBeNull();
  fireEvent.click(screen.getByText(en.pets.retry));
  await screen.findByText("DHPP");
});

it("shows a loading state and recovers from a network error", async () => {
  const { toggle } = await show();
  let rejectRequest!: (error: Error) => void;
  get.mockImplementationOnce(() => new Promise((_, reject) => { rejectRequest = reject; }));
  fireEvent.click(toggle);
  expect(await screen.findByRole("status")).toHaveTextContent(labels.loading);
  rejectRequest(new Error("offline"));
  expect(await screen.findByRole("alert")).toHaveTextContent(labels.error);
  get.mockResolvedValueOnce(response({ pet, items: [shot], meta }));
  fireEvent.click(screen.getByText(en.pets.retry));
  await screen.findByText("DHPP");
});

it("keeps the My Pets pagination labels by default", () => {
  render(
    <NextIntlClientProvider locale="en" messages={en} timeZone="UTC">
      <PetListPagination meta={meta} busy={false} onChange={vi.fn()} />
    </NextIntlClientProvider>,
  );
  expect(screen.getByRole("navigation", { name: en.pets.pagination.label })).toHaveTextContent("Showing 1–5 of 6 pets");
});
