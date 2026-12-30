import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, expect, it, vi } from "vitest";
import axiosClient from "@/api/axios-client";
import { toast } from "@/components/ui/toast";
import { ApiError } from "@/lib/errors";
import en from "@/messages/en.json";
import vietnamese from "@/messages/vi.json";
import { CreateVaccinationDialog } from "./CreateVaccinationDialog";

vi.mock("@/api/axios-client", () => ({ default: { get: vi.fn(), post: vi.fn() } }));
vi.mock("@/components/ui/toast", () => ({ toast: { add: vi.fn() } }));
const pet = { id: crypto.randomUUID(), name: "Mít", avatar_url: null, date_of_birth: "2020-01-01" };
const record = { id: crypto.randomUUID(), pet_id: pet.id, examined_at: "2025-01-03T03:00:00Z" };
const meta = { page: 1, limit: 10, total: 1, total_pages: 1 };
const get = vi.mocked(axiosClient.get);
const post = vi.mocked(axiosClient.post);
const t = en.vaccinations.create;

function customerDialog() {
  const onCreated = vi.fn();
  render(
    <NextIntlClientProvider locale="en" messages={en} timeZone="Asia/Ho_Chi_Minh">
      <QueryClientProvider client={new QueryClient()}>
        <CreateVaccinationDialog area="customer" userId="owner" pet={pet} identity="Dog"
          open checking={false} onOpenChange={vi.fn()} onCreated={onCreated} />
      </QueryClientProvider>
    </NextIntlClientProvider>,
  );
  return onCreated;
}

async function open(locale = "en", fromList = false) {
  const client = new QueryClient();
  const messages = locale === "en" ? en : vietnamese;
  render(
    <NextIntlClientProvider locale={locale} messages={messages} timeZone="Asia/Ho_Chi_Minh">
      <QueryClientProvider client={client}>
        {fromList ? <CreateVaccinationDialog userId="admin" /> :
          <CreateVaccinationDialog pet={pet} identity="Dog" userId="admin" />}
      </QueryClientProvider>
    </NextIntlClientProvider>,
  );
  expect(get).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: messages.vaccinations.create.title }));
  await screen.findByRole("dialog");
  return client;
}

async function fill() {
  fireEvent.change(screen.getByLabelText(/Vaccine/), { target: { value: "DHPP" } });
  fireEvent.click(screen.getByLabelText(/Vaccination date/));
  const [firstDay] = await screen.findAllByText("1", { selector: "button" });
  fireEvent.click(firstDay);
}

afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});

const dog = {
  ...pet, species: "Dog", breed: null, gender: null, weight: null, color: null, notes: null,
  owner: { id: crypto.randomUUID(), full_name: "An Nguyen" },
};
const cat = { ...dog, id: crypto.randomUUID(), name: "Mimi", species: "Cat" };

it.each([
  [400, t.customerInvalid], [401, en.vaccinations.expired], [403, t.forbidden],
  [404, t.customerMissing], [409, t.duplicate], [500, t.failed], [0, t.failed],
] as const)("keeps the customer's draft and pet after a failed save (%i)", async (status, message) => {
  post.mockRejectedValueOnce(status ? new ApiError("failed", status) : new Error("offline"));
  const created = customerDialog();
  await screen.findByRole("dialog");
  expect(screen.getByText(pet.name)).toBeVisible();
  expect(screen.queryByText(t.changePet)).toBeNull();
  expect(screen.queryByRole("checkbox")).toBeNull();
  expect(screen.queryByRole("searchbox")).toBeNull();
  await fill();
  fireEvent.change(screen.getByLabelText(en.vaccinations.location), { target: { value: " Vet A " } });
  fireEvent.click(screen.getByText(t.save));
  expect(await screen.findByRole("alert")).toHaveTextContent(message);
  expect(screen.getByLabelText(/Vaccine/)).toHaveValue("DHPP");
  expect(screen.getByLabelText(en.vaccinations.location)).toHaveValue(" Vet A ");
  expect(get).not.toHaveBeenCalled();
  expect(post).toHaveBeenCalledOnce();
  expect(post).toHaveBeenCalledWith("/api/pets/" + pet.id + "/vaccinations",
    { vaccine_name: "DHPP", administered_at: expect.any(String), administering_clinic_name: "Vet A" },
    { params: { scope: "mine" } });
  expect(created).not.toHaveBeenCalled();
  expect(toast.add).not.toHaveBeenCalled();
});

it.each([
  [200, {}], [201, { pet_id: crypto.randomUUID() }], [201, { source: "ADMIN_RECORDED" }],
  [201, { medical_record_id: record.id }], [201, { recorded_by_clinic_id: crypto.randomUUID() }],
] as const)("rejects unexpected customer creation response %#", async (status, overrides) => {
  post.mockResolvedValueOnce({ status, data: { code: 201, data: {
    id: crypto.randomUUID(), pet_id: pet.id, vaccine_name: "DHPP", source: "SELF_REPORTED",
    administered_at: "2025-01-01", next_due_at: null, administering_clinic_name: null,
    medical_record_id: null, recorded_by_clinic_id: null, batch_number: null, notes: null,
    created_at: record.examined_at, updated_at: record.examined_at, ...overrides,
  } } });
  const created = customerDialog();
  await screen.findByRole("dialog");
  await fill();
  fireEvent.click(screen.getByText(t.save));
  await screen.findByText(t.failed);
  expect(created).not.toHaveBeenCalled();
  expect(toast.add).not.toHaveBeenCalled();
});
function pets(items: typeof dog[], pageInfo = meta) {
  return { data: { code: 200, message: "OK", data: { items, meta: pageInfo } } };
}

it("searches for a pet before enabling vaccination entry and posts for the selected ID", async () => {
  get.mockResolvedValueOnce(pets([dog])).mockResolvedValueOnce(pets([cat]));
  post.mockRejectedValueOnce(new ApiError("duplicate", 409));
  await open("en", true);
  await screen.findByRole("button", { name: /Mít.*An Nguyen/ });
  expect(screen.queryByText(t.save)).toBeNull();
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: " Mimi " } });
  expect(screen.queryByText(dog.name)).toBeNull();
  fireEvent.click(await screen.findByRole("button", { name: /Mimi.*An Nguyen/ }));
  expect(get).toHaveBeenLastCalledWith("/api/pets", expect.objectContaining({
    params: expect.objectContaining({ search: "Mimi", page: 1 }),
  }));
  await fill();
  fireEvent.click(screen.getByText(t.save));
  await screen.findByText(t.duplicate);
  expect(post).toHaveBeenCalledWith("/api/pets/" + cat.id + "/vaccinations",
    expect.objectContaining({ vaccine_name: "DHPP" }), { params: { scope: "all" } });
});

it("confirms draft loss before changing pets and clears the previous medical record", async () => {
  get.mockResolvedValueOnce(pets([dog]))
    .mockResolvedValueOnce({ data: { data: { items: [record], meta } } })
    .mockResolvedValueOnce({ data: { data: { ...record, clinic: { name: "Vet A" } } } })
    .mockResolvedValueOnce(pets([cat]));
  await open("en", true);
  fireEvent.click(await screen.findByText(dog.name));
  fireEvent.change(screen.getByLabelText(/Vaccine/), { target: { value: "DHPP" } });
  fireEvent.click(screen.getByRole("checkbox"));
  fireEvent.click(await screen.findByRole("combobox"));
  const recordOption = await screen.findByRole("option", {
    name: new RegExp(record.id.slice(0, 8)),
  });
  fireEvent.pointerDown(recordOption);
  fireEvent.click(recordOption);
  await screen.findByText(/Vet A/);
  fireEvent.click(screen.getByText(t.changePet));
  fireEvent.click(await screen.findByText(t.continue));
  expect(screen.getByLabelText(/Vaccine/)).toHaveValue("DHPP");
  fireEvent.click(screen.getByText(t.changePet));
  fireEvent.click(await screen.findByText(t.discard));
  fireEvent.click(await screen.findByText(cat.name));
  expect(screen.getByLabelText(/Vaccine/)).toHaveValue("");
  expect(screen.getByRole("checkbox")).not.toBeChecked();
  expect(screen.queryByText(/Vet A/)).toBeNull();
  expect(post).not.toHaveBeenCalled();
});

it("retries a failed pet lookup and paginates the results", async () => {
  get.mockRejectedValueOnce(new ApiError("failed", 400))
    .mockResolvedValueOnce(pets([dog], { ...meta, total: 11, total_pages: 2 }))
    .mockResolvedValueOnce(pets([cat], { ...meta, page: 2, total: 11, total_pages: 2 }));
  await open("en", true);
  fireEvent.click(await screen.findByText(en.vaccinations.retry));
  fireEvent.click(await screen.findByText(t.next));
  await screen.findByText(cat.name);
  expect(get).toHaveBeenLastCalledWith("/api/pets", expect.objectContaining({
    params: expect.objectContaining({ page: 2 }),
  }));
});

it("disables dates up to and including the vaccination date, leaving the following day available", async () => {
  await open();
  fireEvent.click(screen.getByLabelText(/Vaccination date/));
  fireEvent.click(await screen.findByText("12", { selector: "button" }));
  fireEvent.click(screen.getByLabelText(en.vaccinations.next_due_at));
  expect(await screen.findByText("11", { selector: "button" })).toBeDisabled();
  expect(screen.getByText("12", { selector: "button" })).toBeDisabled();
  const next = screen.getByText("13", { selector: "button" });
  expect(next).toBeEnabled();
  fireEvent.click(next);
  expect(screen.queryByText(t.due)).toBeNull();
});

it("warns immediately when the vaccination date catches up with the next dose and allows clearing it", async () => {
  await open("vi");
  const labels = vietnamese.vaccinations;
  fireEvent.click(screen.getByLabelText(labels.next_due_at));
  fireEvent.click(await screen.findByText("12", { selector: "button" }));
  fireEvent.click(screen.getByLabelText(labels.administered_at + " *"));
  fireEvent.click(await screen.findByText("12", { selector: "button" }));
  expect(await screen.findByRole("alert")).toHaveTextContent(labels.create.due);
  expect(screen.getByText(labels.create.save)).toBeDisabled();
  fireEvent.click(screen.getByLabelText(labels.next_due_at));
  fireEvent.click(await screen.findByText(labels.clearDate));
  await waitFor(() => expect(screen.queryByText(labels.create.due)).toBeNull());
  expect(screen.getByText(labels.create.save)).toBeEnabled();
  expect(post).not.toHaveBeenCalled();
});

it("validates required fields in Vietnamese and asks before discarding a draft", async () => {
  const viText = vietnamese.vaccinations.create;
  await open("vi");
  expect(screen.queryByText(viText.changePet)).toBeNull();
  fireEvent.click(screen.getByText(viText.save));
  await screen.findByText(viText.required);
  fireEvent.change(screen.getByLabelText(viText.notes), { target: { value: "test" } });
  fireEvent.click(screen.getByText(viText.cancel));
  fireEvent.click(await screen.findByText(viText.continue));
  expect(screen.getByLabelText(viText.notes)).toHaveValue("test");
  fireEvent.click(screen.getByText(viText.cancel));
  fireEvent.click(await screen.findByText(viText.discard));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  expect(post).not.toHaveBeenCalled();
});

it("loads records only on demand and blocks a different pet's details", async () => {
  get.mockResolvedValueOnce({ data: { data: { items: [record], meta } } })
    .mockResolvedValueOnce({ data: { data: { ...record, pet_id: crypto.randomUUID(), clinic: { name: "Other" } } } });
  await open();
  expect(get).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("checkbox"));
  fireEvent.click(await screen.findByRole("combobox"));
  const recordOption = await screen.findByRole("option", {
    name: new RegExp(record.id.slice(0, 8)),
  });
  fireEvent.pointerDown(recordOption);
  fireEvent.click(recordOption);
  expect(get).toHaveBeenCalledWith("/api/medical-records", { params: expect.objectContaining({ pet_id: pet.id }) });
  await screen.findByText(t.recordError);
  expect(screen.queryByText(/Other/)).toBeNull();
  expect(screen.getByText(t.save)).toBeDisabled();
});

it("saves the selected record only once and refreshes the current user's lists", async () => {
  get.mockResolvedValueOnce({ data: { data: { items: [record], meta } } })
    .mockResolvedValueOnce({ data: { data: { ...record, clinic: { name: "Happy Vet" } } } });
  const client = await open();
  const invalidate = vi.spyOn(client, "invalidateQueries");
  await fill();
  fireEvent.change(screen.getByLabelText(en.vaccinations.location), { target: { value: "Manual" } });
  fireEvent.click(screen.getByRole("checkbox"));
  fireEvent.click(await screen.findByRole("combobox"));
  const recordOption = await screen.findByRole("option", {
    name: new RegExp(record.id.slice(0, 8)),
  });
  fireEvent.pointerDown(recordOption);
  fireEvent.click(recordOption);
  await screen.findByText(/Happy Vet/);
  const response = {
    code: 201, data: {
      id: crypto.randomUUID(), pet_id: pet.id, vaccine_name: "DHPP", source: "ADMIN_RECORDED",
      medical_record_id: record.id, administered_at: "2025-01-01", next_due_at: null,
      administering_clinic_name: "Happy Vet", recorded_by_clinic_id: null, batch_number: null, notes: null,
      created_at: record.examined_at, updated_at: record.examined_at,
    },
  };
  post.mockResolvedValueOnce({ data: response });
  const save = screen.getByText(t.save);
  fireEvent.click(save);
  fireEvent.click(save);
  await waitFor(() => expect(toast.add).toHaveBeenCalledOnce());
  expect(post).toHaveBeenCalledOnce();
  expect(post).toHaveBeenCalledWith("/api/pets/" + pet.id + "/vaccinations", {
    vaccine_name: "DHPP", administered_at: expect.any(String), medical_record_id: record.id,
  }, { params: { scope: "all" } });
  expect(invalidate).toHaveBeenCalledWith({ queryKey: ["vaccinations", "list", "admin"] });
  expect(invalidate).toHaveBeenCalledWith({ queryKey: ["pets", "vaccination-history", "admin", pet.id] });
});

it("keeps the manual site when unlinking and rejects an invalid success response", async () => {
  get.mockResolvedValueOnce({ data: { data: { items: [], meta: { ...meta, total: 0, total_pages: 0 } } } });
  post.mockResolvedValueOnce({ data: { code: 201, data: {} } });
  await open();
  await fill();
  fireEvent.change(screen.getByLabelText(en.vaccinations.location), { target: { value: "  Local Vet  " } });
  fireEvent.click(screen.getByRole("checkbox"));
  await screen.findByText(t.noRecords);
  fireEvent.click(screen.getByRole("checkbox"));
  fireEvent.click(screen.getByText(t.save));
  await screen.findByText(t.failed);
  expect(post).toHaveBeenCalledWith("/api/pets/" + pet.id + "/vaccinations", {
    vaccine_name: "DHPP", administered_at: expect.any(String), administering_clinic_name: "Local Vet",
  }, { params: { scope: "all" } });
  expect(toast.add).not.toHaveBeenCalled();
});

it.each([[400, t.invalid], [401, en.vaccinations.expired], [403, t.forbidden], [404, t.missing], [409, t.duplicate], [500, t.failed]] as const)(
  "preserves the draft after HTTP %i", async (status, message) => {
    post.mockRejectedValueOnce(new ApiError("failed", status));
    await open();
    await fill();
    fireEvent.click(screen.getByText(t.save));
    await screen.findByText(message);
    expect(screen.getByLabelText(/Vaccine/)).toHaveValue("DHPP");
    expect(toast.add).not.toHaveBeenCalled();
    expect(post).toHaveBeenCalledOnce();
  },
);
