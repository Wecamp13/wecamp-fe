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
import { vaccinationDetailsSchema } from "../schemas/vaccination-details.schema";
import { deleteVaccination, getVaccinationById, updateVaccination } from "../api/vaccination.api";
import type { Area, VaccinationDetails } from "../types/vaccination.types";
import { VaccinationDetailsPage } from "./VaccinationDetailsPage";

const router = vi.hoisted(() => ({ replace: vi.fn() }));
vi.mock("next/navigation", () => ({
  useRouter: () => router,
  useParams: () => ({ id: location.pathname.split("/").at(-1) }),
  useSearchParams: () => new URLSearchParams(location.search),
}));
vi.mock("@/api/axios-client", () => ({ default: { get: vi.fn(), delete: vi.fn(), patch: vi.fn() } }));
vi.mock("@/components/ui/toast", () => ({ toast: { add: vi.fn() } }));
const remove = vi.mocked(axiosClient.delete);
const patch = vi.mocked(axiosClient.patch);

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
  patch.mockReset();
  vi.clearAllMocks();
});

it.each(["admin", "clinic-admin", "customer"] as const)("hides delete for %s without delete permission", async area => {
  get.mockResolvedValueOnce({ data: { data: { ...(area === "customer" ? selfReported : record), can_edit: true, can_delete: false } } });
  show(area);
  await screen.findByText(record.vaccine_name);
  expect(screen.getByRole("button", { name: en.vaccinations.edit.action })).toBeVisible();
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

it.each([selfReported, record, { ...record, source: "ADMIN_RECORDED" }])(
  "hides customer editing for $source without permission", async target => {
    get.mockResolvedValueOnce({ data: { data: target } });
    show("customer");
    await screen.findByText(record.vaccine_name);
    expect(screen.queryByRole("button", { name: en.vaccinations.edit.action })).toBeNull();
  },
);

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
  expect(screen.getByRole("button", { name: vietnamese.vaccinations.edit.action })).toBeVisible();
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

const edit = en.vaccinations.edit;
const writable = { ...record, can_edit: true, can_delete: true };
const writeResponse = {
  ...record, pet_id: record.pet.id, recorded_by_clinic_id: record.recorded_by_clinic.id,
};

async function openEdit(area: Area = "admin", overrides: Partial<VaccinationDetails> = {}) {
  const target = area === "customer" ? { ...selfReported, can_edit: true } : writable;
  get.mockResolvedValueOnce({ data: { data: { ...target, ...overrides } } });
  const client = show(area);
  fireEvent.click(await screen.findByRole("button", { name: edit.action }));
  const dialog = within(await screen.findByRole("dialog"));
  return { client, dialog, save: dialog.getByRole("button", { name: edit.save }) };
}

it.each([["admin", "all"], ["clinic-admin", "clinic"]] as const)(
  "saves only changed fields once in %s and refreshes the right queries", async (area, scope) => {
    const { client, dialog, save } = await openEdit(area);
    const list = ["vaccinations", "list", "viewer", { scope }];
    const history = ["pets", "vaccination-history", "viewer", record.pet.id];
    const other = ["vaccinations", "list", "someone-else"];
    for (const key of [list, history, other]) client.setQueryData(key, {});
    expect(dialog.getByDisplayValue("Rabies")).toBeVisible();
    expect(dialog.getByDisplayValue("AB-24")).toBeVisible();
    expect(dialog.queryByLabelText(en.vaccinations.location)).toBeNull();
    expect(dialog.queryByRole("checkbox")).toBeNull();
    expect(save).toBeDisabled();
    const notes = dialog.getByDisplayValue(record.notes);
    fireEvent.change(notes, { target: { value: " Follow up " } });
    expect(save).toBeDisabled();
    fireEvent.change(notes, { target: { value: " Updated " } });
    let finish!: () => void;
    patch.mockImplementationOnce(() => new Promise(resolve => {
      finish = () => resolve({ status: 200, data: { code: 200, data: { ...writeResponse, notes: "Updated" } } });
    }));
    get.mockResolvedValueOnce({ data: { data: { ...record, notes: "Updated" } } });
    fireEvent.click(save);
    fireEvent.click(save);
    await dialog.findByText(en.vaccinations.create.saving);
    expect(patch).toHaveBeenCalledOnce();
    expect(patch).toHaveBeenCalledWith("/api/vaccinations/" + record.id, { notes: "Updated" }, {
      params: { scope }, skipErrorToast: true,
    });
    expect(toast.add).not.toHaveBeenCalled();
    finish();
    await screen.findByText("Updated");
    expect(get).toHaveBeenCalledTimes(2);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.queryByRole("button", { name: edit.action })).toBeNull();
    expect(client.getQueryState(list)?.isInvalidated).toBe(true);
    expect(client.getQueryState(history)?.isInvalidated).toBe(true);
    expect(client.getQueryState(other)?.isInvalidated).toBe(false);
    expect(toast.add).toHaveBeenCalledWith(expect.objectContaining({ type: "success" }));
  },
);

it("updates a customer vaccination site in mine scope and refreshes details, list and history", async () => {
  const { client, dialog, save } = await openEdit("customer", { administering_clinic_name: "Old clinic" });
  const list = ["vaccinations", "list", "viewer", { scope: "mine" }];
  const history = ["pets", "vaccination-history", "viewer", record.pet.id, "mine", 1, 5];
  for (const key of [list, history]) client.setQueryData(key, {});
  expect(save).toBeDisabled();
  expect(dialog.queryByRole("checkbox")).toBeNull();
  fireEvent.change(dialog.getByDisplayValue("Old clinic"), { target: { value: " New clinic " } });
  const updated = { ...selfReported, can_edit: true, administering_clinic_name: "New clinic" };
  patch.mockResolvedValueOnce({ status: 200, data: { code: 200, data: {
    ...updated, pet_id: record.pet.id, recorded_by_clinic_id: null,
  } } });
  get.mockResolvedValueOnce({ data: { data: updated } });
  fireEvent.click(save);
  await screen.findByText("New clinic");
  expect(patch).toHaveBeenCalledOnce();
  expect(patch).toHaveBeenCalledWith("/api/vaccinations/" + record.id, { administering_clinic_name: "New clinic" }, {
    params: { scope: "mine" }, skipErrorToast: true,
  });
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(client.getQueryState(list)?.isInvalidated).toBe(true);
  expect(client.getQueryState(history)?.isInvalidated).toBe(true);
  expect(router.replace).not.toHaveBeenCalled();
});

async function selectDate(label: RegExp, day: string) {
  fireEvent.click(screen.getByLabelText(label));
  fireEvent.click(await screen.findByText(day, { selector: "button[data-day]" }));
  await waitFor(() => expect(document.querySelector("button[data-day]")).toBeNull());
}

it.each(["admin", "customer"] as const)("warns %s when the date changes and sends the existing reminder", async area => {
  const { dialog, save } = await openEdit(area, { next_due_at: record.next_due_at });
  expect(dialog.queryByText(edit.reminder)).toBeNull();
  await selectDate(/Vaccination date/, "12");
  expect(dialog.getByText(edit.reminder)).toBeVisible();
  patch.mockRejectedValueOnce(new ApiError("Conflict", 409));
  fireEvent.click(save);
  await dialog.findByText("Conflict");
  expect(patch.mock.calls[0][1]).toEqual({ administered_at: "2026-03-12", next_due_at: record.next_due_at });
});

it("stops warning after a reminder change, explicit removal or reverting the date", async () => {
  const { dialog, save } = await openEdit("clinic-admin", { administered_at: "2025-03-10" });
  await selectDate(/Vaccination date/, "12");
  expect(dialog.getByText(edit.reminder)).toBeVisible();
  await selectDate(/Vaccination date/, "10");
  expect(dialog.queryByText(edit.reminder)).toBeNull();
  expect(save).toBeDisabled();
  await selectDate(/Vaccination date/, "14");
  await selectDate(/Next dose due/, "15");
  expect(dialog.queryByText(edit.reminder)).toBeNull();
  fireEvent.click(screen.getByLabelText(/Next dose due/));
  fireEvent.click(await screen.findByText(en.vaccinations.clearDate));
  expect(dialog.queryByText(edit.reminder)).toBeNull();
  patch.mockRejectedValueOnce(new ApiError("Duplicate", 409));
  fireEvent.click(save);
  await dialog.findByText("Duplicate");
  expect(patch.mock.calls[0][1]).toEqual({ administered_at: "2025-03-14", next_due_at: null });
});

it("requires correction when the new date reaches the reminder date", async () => {
  const { dialog, save } = await openEdit("admin", { next_due_at: "2026-03-12" });
  await selectDate(/Vaccination date/, "14");
  expect(dialog.getByText(en.vaccinations.create.due)).toBeVisible();
  expect(save).toBeDisabled();
  expect(patch).not.toHaveBeenCalled();
});

it.each(["admin", "customer"] as const)("allows %s to clear an unlinked site, batch and notes", async area => {
  get.mockResolvedValueOnce({ data: { data: { ...selfReported, can_edit: true, notes: record.notes,
    administering_clinic_name: record.administering_clinic_name, batch_number: record.batch_number } } });
  show(area);
  fireEvent.click(await screen.findByRole("button", { name: edit.action }));
  const dialog = within(await screen.findByRole("dialog"));
  for (const value of [record.administering_clinic_name, record.batch_number, record.notes]) {
    fireEvent.change(dialog.getByDisplayValue(value), { target: { value: " " } });
  }
  patch.mockRejectedValueOnce(new ApiError("Invalid", 400));
  fireEvent.click(dialog.getByText(edit.save));
  await dialog.findByText("Invalid");
  expect(patch.mock.calls[0][1]).toEqual({ administering_clinic_name: null, batch_number: null, notes: null });
});

it.each([
  [400, "Invalid"], [401, en.vaccinations.expired], [403, edit.forbidden], [404, labels.notFound],
  [409, "Already updated"], [500, edit.failed], [0, edit.failed],
] as const)("keeps the draft when PATCH fails (%i)", async (status, message) => {
  const { dialog, save } = await openEdit();
  patch.mockRejectedValueOnce(status ? new ApiError(message, status) : new Error("offline"));
  fireEvent.change(dialog.getByDisplayValue(record.notes), { target: { value: "Draft" } });
  fireEvent.click(save);
  expect(await dialog.findByRole("alert")).toHaveTextContent(message);
  expect(dialog.getByDisplayValue("Draft")).toBeVisible();
  expect(patch).toHaveBeenCalledOnce();
  expect(toast.add).not.toHaveBeenCalled();
  if (status === 403 || status === 404) expect(save).toBeDisabled();
  fireEvent.click(dialog.getByText(en.vaccinations.create.cancel));
  await screen.findByRole("alertdialog");
  fireEvent.click(screen.getByText(en.vaccinations.create.continue));
  expect(dialog.getByDisplayValue("Draft")).toBeVisible();
});

it("discards changes only after confirmation", async () => {
  const { dialog } = await openEdit();
  fireEvent.change(dialog.getByDisplayValue(record.notes), { target: { value: "Draft" } });
  fireEvent.click(dialog.getByText(en.vaccinations.create.cancel));
  await screen.findByRole("alertdialog");
  fireEvent.click(screen.getByText(en.vaccinations.create.discard));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  expect(screen.getByText(record.notes)).toBeVisible();
  expect(patch).not.toHaveBeenCalled();
});

it("distinguishes a saved edit from a failed detail refresh", async () => {
  const { dialog, save } = await openEdit();
  patch.mockResolvedValueOnce({ status: 200, data: { code: 200, data: { ...writeResponse, notes: "Saved" } } });
  get.mockRejectedValueOnce(new Error("offline"));
  fireEvent.change(dialog.getByDisplayValue(record.notes), { target: { value: "Saved" } });
  fireEvent.click(save);
  await waitFor(() => expect(toast.add).toHaveBeenCalledWith({ type: "warning", title: edit.refreshError }));
  expect(screen.queryByRole("dialog")).toBeNull();
  get.mockResolvedValueOnce({ data: { data: { ...writable, notes: "Saved" } } });
  fireEvent.click(screen.getByRole("button", { name: en.vaccinations.retry }));
  await screen.findByText("Saved");
  expect(patch).toHaveBeenCalledOnce();
});

it("does not overwrite a draft on background refresh or carry it into another account", async () => {
  const { client, dialog } = await openEdit();
  fireEvent.change(dialog.getByDisplayValue(record.notes), { target: { value: "My draft" } });
  get.mockResolvedValueOnce({ data: { data: { ...writable, notes: "New server value" } } });
  await act(() => client.invalidateQueries({ queryKey: ["vaccinations", "detail"] }));
  expect(dialog.getByDisplayValue("My draft")).toBeVisible();
  const { user, setSession } = useAuthStore.getState();
  if (!user) throw new Error("No active viewer");
  get.mockResolvedValueOnce({ data: { data: writable } });
  act(() => setSession({ ...user, id: "another" }, ["ADMIN"]));
  await screen.findByText(record.vaccine_name);
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(patch).not.toHaveBeenCalled();
});

it.each([
  { id: crypto.randomUUID() }, { pet_id: crypto.randomUUID() }, { medical_record_id: null },
  { recorded_by_clinic_id: null }, { source: "ADMIN_RECORDED" },
])("rejects an inconsistent update response %#", async overrides => {
  patch.mockResolvedValueOnce({ status: 200, data: { code: 200, data: { ...writeResponse, ...overrides } } });
  await expect(updateVaccination(vaccinationDetailsSchema.parse({ data: writable }).data, "all", { notes: null }))
    .rejects.toThrow();
});

it("keeps a linked vaccination site read-only even with a missing clinic summary", async () => {
  const { dialog } = await openEdit("admin", { recorded_by_clinic: null, medical_record_id: null });
  expect(dialog.queryByLabelText(en.vaccinations.location)).toBeNull();
  expect(dialog.getByText(/Main Street/)).toBeVisible();
});
