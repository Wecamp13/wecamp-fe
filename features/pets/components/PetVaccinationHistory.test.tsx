import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, expect, it, vi } from "vitest";
import axiosClient from "@/api/axios-client";
import { toast } from "@/components/ui/toast";
import queryClient from "@/api/query-client";
import { ApiError } from "@/lib/errors";
import en from "@/messages/en.json";
import vietnamese from "@/messages/vi.json";
import { PetDetails } from "./PetDetails";
import { PetListPagination } from "./PetListPagination";

vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn() }) }));
vi.mock("@/api/axios-client", () => ({ default: { get: vi.fn(), post: vi.fn() } }));
vi.mock("@/components/ui/toast", () => ({ toast: { add: vi.fn() } }));
const viewer = vi.hoisted(() => ({ id: "viewer", roles: ["CUSTOMER"] }));
vi.mock("@/features/profile/hooks/use-profile-identity", () => ({
  useProfileIdentity: () => ({ data: viewer }),
}));

const get = vi.mocked(axiosClient.get);
const post = vi.mocked(axiosClient.post);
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

async function show(locale = "en", autoOpen = false) {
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
  if (!autoOpen) expect(get).toHaveBeenCalledTimes(1);
  return { toggle, client, changePet: (id: string) => rerender(profile(id)) };
}

afterEach(() => {
  cleanup();
  get.mockReset();
  post.mockReset();
  vi.clearAllMocks();
  viewer.id = "viewer";
  viewer.roles = ["CUSTOMER"];
});

it("opens page one and scrolls to vaccination history after deletion", async () => {
  const previousUrl = window.location.href;
  const scroll = vi.fn();
  const previousScroll = HTMLElement.prototype.scrollIntoView;
  HTMLElement.prototype.scrollIntoView = scroll;
  try {
    window.history.replaceState(null, "", "/customer/pets/" + pet.id + "#vaccination-history");
    get.mockResolvedValue(response({ pet, items: [], meta: { ...meta, total: 0, total_pages: 0 } }));
    const { toggle } = await show("en", true);
    expect(await screen.findByText(labels.empty)).toBeVisible();
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(scroll.mock.contexts[0]).toBe(document.getElementById("vaccination-history"));
    expect(get).toHaveBeenLastCalledWith("/api/pets/" + pet.id + "/vaccinations", expect.objectContaining({
      params: { scope: "mine", page: 1, limit: 5 },
    }));
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "false");
  } finally {
    window.history.replaceState(null, "", previousUrl);
    HTMLElement.prototype.scrollIntoView = previousScroll;
  }
});

const create = en.vaccinations.create;

it.each([false, true])("opens refreshed history on page one after a self-report (from page two: %s)", async fromPageTwo => {
  const { toggle, client } = await show();
  if (fromPageTwo) {
    get.mockResolvedValueOnce(response({ pet, items: [shot], meta }));
    fireEvent.click(toggle);
    await screen.findByText("DHPP");
    get.mockResolvedValueOnce(response({ pet, items: [{ ...shot, vaccine_name: "Older" }], meta: { ...meta, page: 2 } }));
    fireEvent.click(screen.getByRole("button", { name: en.pets.pagination.next }));
    await screen.findByText("Older");
  }
  const list = ["vaccinations", "list", viewer.id, { scope: "mine" }];
  const other = ["vaccinations", "list", "someone-else"];
  client.setQueryData(list, {});
  client.setQueryData(other, {});
  fireEvent.click(screen.getByRole("button", { name: create.customerTitle }));
  const dialog = within(await screen.findByRole("dialog"));
  expect(toggle).toHaveAttribute("aria-expanded", String(fromPageTwo));
  expect(get).toHaveBeenCalledTimes(fromPageTwo ? 3 : 1);
  expect(dialog.getByText(pet.name)).toBeVisible();
  expect(dialog.queryByText(create.link)).toBeNull();
  fireEvent.change(dialog.getByLabelText(/Vaccine/), { target: { value: "Rabies" } });
  fireEvent.click(dialog.getByLabelText(/Vaccination date/));
  const [firstDay] = await screen.findAllByText("1", { selector: "button[data-day]" });
  fireEvent.click(firstDay);
  const self = { ...shot, vaccine_name: "Rabies", source: "SELF_REPORTED", recorded_by_clinic: null };
  const now = new Date().toISOString();
  post.mockResolvedValueOnce({ status: 201, data: { code: 201, data: {
    ...self, pet_id: pet.id, medical_record_id: null, recorded_by_clinic_id: null,
    batch_number: null, notes: null, created_at: now, updated_at: now,
  } } });
  get.mockResolvedValue(response({ pet, items: [self], meta }));
  const save = dialog.getByText(create.save);
  fireEvent.click(save);
  fireEvent.click(save);
  await screen.findByText("Rabies");
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(toggle).toHaveAttribute("aria-expanded", "true");
  expect(post).toHaveBeenCalledOnce();
  expect(get).toHaveBeenLastCalledWith("/api/pets/" + pet.id + "/vaccinations", expect.objectContaining({
    params: { scope: "mine", page: 1, limit: 5 },
  }));
  expect(client.getQueryState(list)?.isInvalidated).toBe(true);
  expect(client.getQueryState(other)?.isInvalidated).toBe(false);
  expect(toast.add).toHaveBeenCalledWith(expect.objectContaining({
    type: "success", description: expect.objectContaining({
      props: expect.objectContaining({ href: "/customer/vaccinations?pet_id=" + pet.id }),
    }),
  }));
  fireEvent.click(screen.getByRole("button", { name: create.customerTitle }));
  expect(await screen.findByLabelText(/Vaccine/)).toHaveValue("");
});

it("keeps the draft during profile refresh and clears it when the pet changes", async () => {
  const { client, changePet } = await show("vi");
  const createVi = vietnamese.vaccinations.create;
  fireEvent.click(screen.getByRole("button", { name: createVi.customerTitle }));
  const notes = await screen.findByLabelText(createVi.notes);
  fireEvent.change(notes, { target: { value: "Bản nháp" } });
  let finish!: () => void;
  get.mockImplementationOnce(() => new Promise(resolve => { finish = () => resolve(response(pet)); }));
  void client.invalidateQueries({ queryKey: ["pets", "detail", viewer.id, pet.id] });
  await waitFor(() => expect(screen.getByText(createVi.save)).toBeDisabled());
  await act(async () => finish());
  await waitFor(() => expect(screen.getByText(createVi.save)).toBeEnabled());
  expect(screen.getByLabelText(createVi.notes)).toHaveValue("Bản nháp");
  const otherPet = { ...pet, name: "Kem", id: crypto.randomUUID() };
  get.mockResolvedValueOnce(response(otherPet));
  changePet(otherPet.id);
  await screen.findByRole("heading", { name: otherPet.name });
  expect(screen.queryByRole("dialog")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: createVi.customerTitle }));
  expect(await screen.findByLabelText(createVi.notes)).toHaveValue("");
});

it("clears the draft on account change and respects the existing mixed-role guard", async () => {
  const { changePet } = await show();
  fireEvent.click(screen.getByRole("button", { name: create.customerTitle }));
  fireEvent.change(await screen.findByLabelText(create.notes), { target: { value: "private" } });
  viewer.id = "second";
  get.mockRejectedValueOnce(new ApiError("missing", 404));
  changePet(pet.id);
  await screen.findByRole("alert");
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(screen.queryByDisplayValue("private")).toBeNull();
  viewer.roles = ["ADMIN", "CUSTOMER"];
  changePet(pet.id);
  expect(screen.getByRole("alert")).toHaveTextContent(en.pets.forbidden);
  expect(screen.queryByText(create.customerTitle)).toBeNull();
  expect(post).not.toHaveBeenCalled();
});

it("links each vaccination to its customer details with the current pet filter", async () => {
  const { toggle } = await show();
  const self = {
    ...shot, id: crypto.randomUUID(), vaccine_name: "Rabies", source: "SELF_REPORTED", recorded_by_clinic: null,
  };
  get.mockResolvedValueOnce(response({ pet, items: [shot, self], meta: { ...meta, total: 2, total_pages: 1 } }));
  fireEvent.click(toggle);
  for (const record of [shot, self]) {
    const link = await screen.findByRole("link", { name: new RegExp(record.vaccine_name) });
    expect(link).toHaveAttribute("href", "/customer/vaccinations/" + record.id + "?pet_id=" + pet.id);
  }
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
