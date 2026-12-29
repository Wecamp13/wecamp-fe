import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, expect, it, vi } from "vitest";
import axiosClient from "@/api/axios-client";
import { toast } from "@/components/ui/toast";
import { ApiError } from "@/lib/errors";
import en from "@/messages/en.json";
import vietnamese from "@/messages/vi.json";
import { useAuthStore } from "@/stores/use-auth-store";
import { deleteVaccination, getVaccinationById } from "../api/vaccination.api";
import type { Area } from "../types/vaccination.types";
import { VaccinationDetailsPage } from "./VaccinationDetailsPage";

const router = vi.hoisted(() => ({ replace: vi.fn() }));
vi.mock("next/navigation", () => ({
  useRouter: () => router,
  useParams: () => ({ id: location.pathname.split("/").at(-1) }),
  useSearchParams: () => new URLSearchParams(location.search),
}));
vi.mock("@/api/axios-client", () => ({ default: { get: vi.fn(), delete: vi.fn() } }));
vi.mock("@/components/ui/toast", () => ({ toast: { add: vi.fn() } }));
const remove = vi.mocked(axiosClient.delete);

const get = vi.mocked(axiosClient.get);
const labels = en.vaccinations.details;
const record = {
  id: crypto.randomUUID(),
  pet: { id: crypto.randomUUID(), name: "Mít", species: "Dog", avatar_url: null },
  vaccine_name: "Rabies",
  administered_at: "2026-03-01",
  next_due_at: "2027-03-01",
  source: "CLINIC_RECORDED",
  administering_clinic_name: "Main Street",
  recorded_by_clinic: { id: crypto.randomUUID(), name: "Happy Pet" },
  batch_number: "AB-24",
  medical_record_id: crypto.randomUUID(),
  notes: "Follow up",
  created_at: "2026-03-01T09:00:00.000Z",
  updated_at: "2026-03-02T10:00:00.000Z",
  can_edit: false,
  can_delete: false,
};

const selfReported = {
  ...record, source: "SELF_REPORTED", can_delete: true,
  batch_number: null, medical_record_id: null, next_due_at: null, notes: null,
  recorded_by_clinic: null, administering_clinic_name: null,
};

function show(area: Area, id = record.id, query = "", locale = "en") {
  history.replaceState(null, "", "/" + area + "/vaccinations/" + id + query);
  const roles = ["ADMIN", "CLINIC_ADMIN", "CUSTOMER"] as const;
  useAuthStore.getState().setSession({
    id: "viewer", email: "", full_name: "", phone: "", avatar_url: null,
    created_at: "", updated_at: "", roles: [...roles],
  }, [...roles]);
  const client = new QueryClient();
  render(
    <NextIntlClientProvider locale={locale} messages={locale === "vi" ? vietnamese : en} timeZone="America/Los_Angeles">
      <QueryClientProvider client={client}>
        <VaccinationDetailsPage area={area} />
      </QueryClientProvider>
    </NextIntlClientProvider>,
  );
  return client;
}

afterEach(() => {
  cleanup();
  useAuthStore.getState().clearAuth();
  get.mockReset();
  remove.mockReset();
  vi.clearAllMocks();
});

it.each(["admin", "clinic-admin", "customer"] as const)("hides delete for %s without delete permission", async area => {
  get.mockResolvedValueOnce({ data: { data: { ...record, can_edit: true, can_delete: false } } });
  show(area);
  await screen.findByText(record.vaccine_name);
  expect(screen.queryByRole("button", { name: en.vaccinations.delete.action })).toBeNull();
});

it.each([
  ["admin", "all", record], ["clinic-admin", "clinic", record], ["customer", "mine", selfReported],
] as const)("redirects %s after confirmed deletion and invalidates only affected caches", async (area, scope, target) => {
  const suffix = "?page=2&source=" + target.source + "&sort_by=vaccine_name&searchKey=" + crypto.randomUUID();
  get.mockResolvedValueOnce({ data: { data: { ...target, can_delete: true } } });
  let finish!: () => void;
  remove.mockImplementationOnce(() => new Promise(resolve => {
    finish = () => resolve({ status: 204 });
  }));
  const client = show(area, record.id, suffix, "vi");
  const list = ["vaccinations", "list", "viewer", { scope, page: 2 }];
  const history = ["pets", "vaccination-history", "viewer", record.pet.id, "mine", 1, 5];
  const unrelated = ["vaccinations", "list", "other"];
  const otherPet = ["pets", "vaccination-history", "viewer", crypto.randomUUID()];
  for (const key of [list, history, unrelated, otherPet]) client.setQueryData(key, {});
  const action = vietnamese.vaccinations.delete.action;
  fireEvent.click(await screen.findByRole("button", { name: action }));
  const dialog = within(await screen.findByRole("alertdialog"));
  expect(remove).not.toHaveBeenCalled();
  const confirm = dialog.getByRole("button", { name: action });
  fireEvent.click(confirm);
  fireEvent.click(confirm);
  await dialog.findByText(vietnamese.vaccinations.delete.pending);
  expect(confirm).toBeDisabled();
  expect(dialog.getByText(vietnamese.vaccinations.delete.cancel)).toBeDisabled();
  expect(remove).toHaveBeenCalledOnce();
  expect(remove).toHaveBeenCalledWith("/api/vaccinations/" + record.id, { params: { scope } });
  expect(toast.add).not.toHaveBeenCalled();
  expect(router.replace).not.toHaveBeenCalled();
  finish();
  const destination = area === "customer"
    ? "/customer/pets/" + target.pet.id + "#vaccination-history"
    : "/" + area + "/vaccinations" + suffix;
  await waitFor(() => expect(router.replace).toHaveBeenCalledWith(destination));
  expect(toast.add).toHaveBeenCalledOnce();
  expect(client.getQueryState(list)?.isInvalidated).toBe(true);
  expect(client.getQueryState(history)?.isInvalidated).toBe(true);
  expect(client.getQueryState(unrelated)?.isInvalidated).toBe(false);
  expect(client.getQueryState(otherPet)?.isInvalidated).toBe(false);
  expect(get).toHaveBeenCalledOnce();
  cleanup();
  await waitFor(() => expect(client.getQueryState(["vaccinations", "detail", "viewer", scope, record.id])).toBeUndefined());
});

it("hides delete for a self-reported vaccination without delete permission", async () => {
  get.mockResolvedValueOnce({ data: { data: { ...selfReported, can_edit: true, can_delete: false } } });
  show("customer");
  await screen.findByText(record.vaccine_name);
  expect(screen.queryByRole("button", { name: en.vaccinations.delete.action })).toBeNull();
});

it.each(["cancel", "Escape"])("restores customer focus after %s without deleting", async method => {
  get.mockResolvedValueOnce({ data: { data: selfReported } });
  show("customer");
  const trigger = await screen.findByRole("button", { name: en.vaccinations.delete.action });
  fireEvent.click(trigger);
  const dialog = within(await screen.findByRole("alertdialog"));
  for (const value of [record.pet.name, record.vaccine_name, "Mar 1, 2026"]) {
    expect(dialog.getByText(value)).toBeVisible();
  }
  const cancel = dialog.getByRole("button", { name: en.vaccinations.delete.cancel });
  await waitFor(() => expect(cancel).toHaveFocus());
  if (method === "Escape") fireEvent.keyDown(cancel, { key: "Escape" });
  else fireEvent.click(cancel);
  await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
  await waitFor(() => expect(trigger).toHaveFocus());
  expect(remove).not.toHaveBeenCalled();
});

it.each([
  [400, en.vaccinations.delete.invalid], [401, en.vaccinations.expired],
  [403, en.vaccinations.delete.forbidden], [404, labels.notFound],
  [500, en.vaccinations.delete.unconfirmed], [0, en.vaccinations.delete.unconfirmed],
  [200, en.vaccinations.delete.unconfirmed],
] as const)("keeps customer details visible if deletion is not confirmed (%i)", async (status, message) => {
  get.mockResolvedValueOnce({ data: { data: selfReported } });
  if (status === 200) remove.mockResolvedValueOnce({ status });
  else remove.mockRejectedValueOnce(status ? new ApiError("failure", status) : new Error("offline"));
  show("customer");
  const action = en.vaccinations.delete.action;
  fireEvent.click(await screen.findByRole("button", { name: action }));
  const dialog = within(await screen.findByRole("alertdialog"));
  fireEvent.click(dialog.getByRole("button", { name: action }));
  expect(await dialog.findByRole("alert")).toHaveTextContent(message);
  fireEvent.click(dialog.getByText(en.vaccinations.delete.cancel));
  await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
  expect(screen.getByText(record.vaccine_name)).toBeVisible();
  expect(remove).toHaveBeenCalledOnce();
  expect(router.replace).not.toHaveBeenCalled();
  expect(toast.add).not.toHaveBeenCalled();
});

it.each(["admin", "clinic-admin"] as const)("keeps a failed deletion on the %s detail page without a success message", async area => {
  get.mockResolvedValueOnce({ data: { data: { ...record, can_delete: true } } });
  remove.mockRejectedValueOnce(new ApiError("denied", 403));
  show(area);
  const action = en.vaccinations.delete.action;
  fireEvent.click(await screen.findByRole("button", { name: action }));
  const dialog = within(await screen.findByRole("alertdialog"));
  fireEvent.click(dialog.getByRole("button", { name: action }));
  expect(await dialog.findByRole("alert")).toHaveTextContent(en.vaccinations.delete.forbidden);
  expect(router.replace).not.toHaveBeenCalled();
  expect(toast.add).not.toHaveBeenCalled();
});

it("rejects an invalid ID before deleting", async () => {
  await expect(deleteVaccination("invalid", "all")).rejects.toThrow();
  expect(remove).not.toHaveBeenCalled();
});

it.each([
  ["admin", "all"], ["clinic-admin", "clinic"], ["customer", "mine"],
] as const)("uses the %s route scope and returns to the pet or filtered list", async (area, scope) => {
  get.mockResolvedValueOnce({ data: { data: record } });
  const suffix = "?page=2&source=CLINIC_RECORDED&sort_by=vaccine_name&searchKey=" + crypto.randomUUID();
  const client = show(area, record.id, suffix + "&scope=bad&search=private" + (area === "customer" ? "&pet_id=" + crypto.randomUUID() : ""));
  expect(screen.getByRole("status")).toHaveTextContent(labels.loading);
  await screen.findByText("Rabies");
  expect(get).toHaveBeenCalledWith("/api/vaccinations/" + record.id, {
    params: { scope }, signal: expect.any(AbortSignal),
  });
  expect(client.getQueryData(["vaccinations", "detail", "viewer", scope, record.id])).toEqual(record);
  if (area === "customer") {
    expect(screen.getByRole("link", { name: "Back to Mít’s profile" }))
      .toHaveAttribute("href", "/customer/pets/" + record.pet.id + "#vaccination-history");
  } else {
    expect(screen.getByRole("link", { name: labels.back })).toHaveAttribute("href", "/" + area + "/vaccinations" + suffix);
  }
  for (const value of ["Mít", "Happy Pet", "Main Street", "AB-24", "Mar 1, 2026", record.medical_record_id, "Follow up"]) {
    expect(screen.getByText(value)).toBeVisible();
  }
});

it("supports direct navigation to a self-reported record with optional fields missing", async () => {
  get.mockResolvedValueOnce({ data: { data: { ...selfReported, can_edit: true } } });
  show("customer", record.id, "", "vi");
  await screen.findByText(vietnamese.vaccinations.SELF_REPORTED);
  expect(screen.getAllByText(vietnamese.vaccinations.details.missing)).toHaveLength(6);
  expect(screen.getByRole("link", { name: "Quay lại hồ sơ Mít" }))
    .toHaveAttribute("href", "/customer/pets/" + selfReported.pet.id + "#vaccination-history");
  expect(screen.getByRole("button", { name: vietnamese.vaccinations.delete.action })).toBeVisible();
});

it.each([
  [true, true], [false, true], [true, false], [false, false],
])("retains independent edit (%s) and delete (%s) permissions", async (can_edit, can_delete) => {
  get.mockResolvedValueOnce({ data: { data: { ...record, can_edit, can_delete } } });
  const result = await getVaccinationById(record.id, "clinic", new AbortController().signal);
  expect(result).toMatchObject({ can_edit, can_delete });
});

it("rejects an invalid ID before fetching", () => {
  show("admin", "invalid");
  expect(screen.getByRole("alert")).toHaveTextContent(labels.invalid);
  expect(get).not.toHaveBeenCalled();
});

it("drops the previous record when the viewer changes and blocks a missing role", async () => {
  get.mockResolvedValueOnce({ data: { data: record } })
    .mockRejectedValueOnce(new ApiError("missing", 404));
  show("customer");
  await screen.findByText("Rabies");
  const { user, setSession } = useAuthStore.getState();
  if (!user) throw new Error("Expected an authenticated viewer");
  act(() => setSession({ ...user, id: "second" }, ["CUSTOMER"]));
  expect(screen.queryByText("Rabies")).toBeNull();
  expect(await screen.findByRole("alert")).toHaveTextContent(labels.notFound);
  act(() => setSession(user, ["ADMIN"]));
  expect(screen.getByRole("alert")).toHaveTextContent(labels.forbidden);
  expect(get).toHaveBeenCalledTimes(2);
});

it.each([
  [400, labels.invalid], [401, en.vaccinations.expired], [403, labels.forbidden], [404, labels.notFound],
] as const)("handles HTTP %i without retrying", async (status, message) => {
  get.mockRejectedValueOnce(new ApiError("failure", status));
  show("customer");
  expect(await screen.findByRole("alert")).toHaveTextContent(message);
  expect(screen.getByRole("link", { name: en.pets.details.back })).toHaveAttribute("href", "/customer/pets");
  expect(screen.queryByRole("button")).toBeNull();
  expect(get).toHaveBeenCalledTimes(1);
});

it.each([
  { ...record, id: crypto.randomUUID() }, { ...record, can_edit: "false" },
])("rejects invalid data and recovers on retry", async (data) => {
  get.mockResolvedValueOnce({ data: { data } }).mockResolvedValueOnce({ data: { data: record } });
  show("admin");
  expect(await screen.findByRole("alert")).toHaveTextContent(labels.error);
  expect(screen.queryByText("Rabies")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: en.vaccinations.retry }));
  await screen.findByText("Rabies");
});
