import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, expect, it, vi } from "vitest";
import axiosClient from "@/api/axios-client";
import { toast } from "@/components/ui/toast";
import AppointmentMedicalRecordDetail from "@/features/medical-records/components/AppointmentMedicalRecordDetail";
import MedicalRecordDetailPage from "@/features/medical-records/components/MedicalRecordDetailPage";
import { ApiError } from "@/lib/errors";
import en from "@/messages/en.json";
import viMessages from "@/messages/vi.json";
import { CreateVaccinationDialog } from "./CreateVaccinationDialog";
import { ClinicVaccinationAction } from "./ClinicVaccinationAction";

vi.mock("@/api/axios-client", () => ({ default: { get: vi.fn(), post: vi.fn() } }));
vi.mock("@/components/ui/toast", () => ({ toast: { add: vi.fn() } }));
vi.mock("next/navigation", () => ({ useParams: () => ({ id: location.pathname.split("/").at(-1) }) }));
vi.mock("@/features/profile/hooks/use-profile-identity", () => ({ useProfileIdentity: () => ({ data: profile }) }));
vi.mock("@/features/medical-records/hooks/use-medical-records", () => ({
  default: () => ({ useMedicalRecordDetail: () => ({ data: record }) }),
}));
vi.mock("@/features/medical-records/hooks/use-appointment-med-record", () => ({
  default: () => ({ useAppointmentMedRecordDetail: () => ({ data: record }) }),
}));
vi.mock("@/features/medical-records/components/MedicalRecordUpdateDialog", () => ({ MedicalRecordUpdateDialog: () => null }));
vi.mock("@/features/medical-records/components/MedicalRecordDetails", () => ({ MedicalRecordDetails: () => null }));
vi.mock("@/features/medical-records/components/AppointmentMedicalRecordCreateForm", () => ({ default: () => null }));
vi.mock("@/features/prescriptions/components/MedicalRecordPrescription", () => ({ MedicalRecordPrescription: () => null }));

const profile = { id: "viewer", roles: ["CLINIC_ADMIN", "ADMIN"] };
const pet = { id: crypto.randomUUID(), name: "Kem", species: "Cat" };
const clinic = { id: crypto.randomUUID(), name: "Happy Clinic" };
const record = {
  id: crypto.randomUUID(), appointment_id: crypto.randomUUID(), pet, clinic,
  pet_id: pet.id, clinic_id: clinic.id, examined_at: "2025-05-15T10:00:00Z",
};
const created = {
  id: crypto.randomUUID(), pet_id: pet.id, medical_record_id: record.id, recorded_by_clinic_id: clinic.id,
  vaccine_name: "DHPP", source: "CLINIC_RECORDED", administering_clinic_name: clinic.name,
  administered_at: "2025-05-15", next_due_at: null, notes: null, batch_number: null,
  created_at: record.examined_at, updated_at: record.examined_at,
};
const post = vi.mocked(axiosClient.post);
const t = en.vaccinations.create;

function show(element = <ClinicVaccinationAction record={record} profile={profile} />, locale = "en") {
  const client = new QueryClient();
  render(
    <NextIntlClientProvider locale={locale} messages={locale === "vi" ? viMessages : en} timeZone="Asia/Ho_Chi_Minh">
      <QueryClientProvider client={client}>{element}</QueryClientProvider>
    </NextIntlClientProvider>,
  );
  return client;
}

async function fill() {
  fireEvent.click(screen.getByRole("button", { name: t.clinicTitle }));
  await screen.findByRole("dialog");
  fireEvent.change(screen.getByLabelText(/Vaccine/), { target: { value: "DHPP" } });
  fireEvent.click(screen.getByLabelText(/Vaccination date/));
  const [first] = await screen.findAllByText("1", { selector: "button" });
  fireEvent.click(first);
  return screen.getByText(t.save);
}

afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});

it.each(["appointment", "record"])("opens a fixed clinic form from the %s page", async entry => {
  const appointment = entry === "appointment";
  history.replaceState(null, "", "/" + (appointment ? record.appointment_id : record.id));
  show(appointment ? <AppointmentMedicalRecordDetail area="clinic-admin" /> : <MedicalRecordDetailPage area="clinic-admin" />, "vi");
  const labels = viMessages.vaccinations.create;
  fireEvent.click(screen.getByRole("button", { name: labels.clinicTitle }));
  const dialog = await screen.findByRole("dialog");
  expect(dialog).toHaveTextContent(pet.name);
  expect(dialog).toHaveTextContent(clinic.name);
  expect(dialog).toHaveTextContent("2025");
  expect(screen.queryByText(labels.changePet)).toBeNull();
  expect(screen.queryByText(labels.link)).toBeNull();
  expect(screen.queryByLabelText(viMessages.vaccinations.location)).toBeNull();
  expect(axiosClient.get).not.toHaveBeenCalled();
  fireEvent.click(screen.getByText(labels.cancel));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  expect(screen.queryByRole("alertdialog")).toBeNull();
});

it("hides the action for other areas, missing permissions and inconsistent context", () => {
  history.replaceState(null, "", "/" + record.id);
  show(<>
    <MedicalRecordDetailPage area="admin" />
    <AppointmentMedicalRecordDetail area="customer" />
    <ClinicVaccinationAction record={record} profile={{ ...profile, roles: ["ADMIN"] }} />
    <ClinicVaccinationAction record={{ ...record, id: "" }} profile={profile} />
    <ClinicVaccinationAction record={{ ...record, pet_id: crypto.randomUUID() }} profile={profile} />
    <ClinicVaccinationAction record={{ ...record, clinic_id: crypto.randomUUID() }} profile={profile} />
  </>);
  expect(screen.queryByRole("button", { name: t.clinicTitle })).toBeNull();
});

it("saves once, refreshes affected queries and links to the pet at the current clinic", async () => {
  let finish!: () => void;
  post.mockImplementationOnce(() => new Promise(resolve => {
    finish = () => resolve({ status: 201, data: { code: 201, data: created } });
  }));
  const client = show();
  const list = ["vaccinations", "list", profile.id, { scope: "clinic" }];
  const history = ["pets", "vaccination-history", profile.id, pet.id];
  for (const key of [list, history]) client.setQueryData(key, {});
  const save = await fill();
  fireEvent.click(save);
  fireEvent.click(save);
  await screen.findByText(t.saving);
  expect(post).toHaveBeenCalledOnce();
  expect(post).toHaveBeenCalledWith("/api/pets/" + pet.id + "/vaccinations", {
    vaccine_name: "DHPP", administered_at: expect.any(String), medical_record_id: record.id,
  }, { params: { scope: "clinic" } });
  expect(toast.add).not.toHaveBeenCalled();
  finish();
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  expect(toast.add).toHaveBeenCalledWith(expect.objectContaining({
    type: "success", description: expect.objectContaining({
      props: expect.objectContaining({ href: "/clinic-admin/vaccinations?pet_id=" + pet.id + "&clinic_id=" + clinic.id }),
    }),
  }));
  for (const key of [list, history]) expect(client.getQueryState(key)?.isInvalidated).toBe(true);
});

it.each([
  [400, t.invalid], [401, en.vaccinations.expired], [403, t.clinicForbidden], [404, t.missing],
  [409, t.duplicate], [500, t.failed], [0, t.failed],
] as const)("keeps the draft on failure %i and confirms before discarding", async (status, message) => {
  post.mockRejectedValueOnce(status ? new ApiError("failure", status) : new Error("offline"));
  show();
  fireEvent.click(await fill());
  expect(await screen.findByRole("alert")).toHaveTextContent(message);
  expect(screen.getByLabelText(/Vaccine/)).toHaveValue("DHPP");
  expect(post).toHaveBeenCalledOnce();
  expect(toast.add).not.toHaveBeenCalled();
  fireEvent.click(screen.getByText(t.cancel));
  expect(await screen.findByRole("alertdialog")).toHaveTextContent(t.discardTitle);
});

it.each([
  [200, {}], [201, { pet_id: crypto.randomUUID() }], [201, { source: "ADMIN_RECORDED" }],
  [201, { medical_record_id: crypto.randomUUID() }], [201, { recorded_by_clinic_id: crypto.randomUUID() }],
  [201, { recorded_by_clinic_id: null }],
] as const)("does not confirm an unexpected clinic response %#", async (status, overrides) => {
  post.mockResolvedValueOnce({ status, data: { code: 201, data: { ...created, ...overrides } } });
  show();
  fireEvent.click(await fill());
  expect(await screen.findByRole("alert")).toHaveTextContent(t.failed);
  expect(toast.add).not.toHaveBeenCalled();
});

const visit = {
  id: record.appointment_id, status: "COMPLETED", appointment_date: "2025-05-15", clinic, pet,
  requested_by: { full_name: "Ngân" }, service_name_snapshot: "Check-up",
};
const assigned = { ...clinic, is_active: true };
const second = { id: crypto.randomUUID(), name: "Second", is_active: true };
const get = vi.mocked(axiosClient.get);
function list(items: unknown[], total = items.length) {
  return { data: { data: { items, meta: { total } } } };
}

async function openPicker(clinics = [assigned], preferredClinicId?: string) {
  get.mockResolvedValueOnce(list(clinics));
  show(<CreateVaccinationDialog area="clinic-admin" userId={profile.id} preferredClinicId={preferredClinicId} />);
  expect(get).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: t.clinicTitle }));
  await screen.findByText(t.chooseVisit);
  expect(get).toHaveBeenCalledWith("/api/clinics/assigned", expect.anything());
}

async function chooseClinic(name: string) {
  const trigger = await screen.findByRole("combobox", {}, { timeout: 5000 });
  fireEvent.click(trigger);
  const option = await screen.findByRole("option", { name });
  fireEvent.pointerDown(option);
  fireEvent.click(option);
}

async function pickVisit() {
  get.mockResolvedValueOnce(list([assigned])).mockResolvedValueOnce(list([visit]));
  show(<CreateVaccinationDialog area="clinic-admin" userId={profile.id} />);
  fireEvent.click(screen.getByRole("button", { name: t.clinicTitle }));
  fireEvent.click(await screen.findByRole("radio", { name: /Kem.*Ngân.*Check-up/ }));
  expect(get).toHaveBeenCalledTimes(2);
  fireEvent.click(screen.getByText(t.nextStep));
}

it("checks only the selected visit and posts its fixed medical record from the list dialog", async () => {
  get.mockResolvedValue({ data: { data: record } });
  await pickVisit();
  const input = await screen.findByLabelText(/Vaccine/);
  expect(get).toHaveBeenLastCalledWith("/api/appointments/" + visit.id + "/medical-record", { skipErrorToast: true });
  expect(screen.queryByLabelText(en.vaccinations.location)).toBeNull();
  fireEvent.change(input, { target: { value: "DHPP" } });
  fireEvent.click(screen.getByLabelText(/Vaccination date/));
  fireEvent.click((await screen.findAllByText("1", { selector: "button[data-day]" }))[0]);
  post.mockResolvedValueOnce({ status: 201, data: { code: 201, data: created } });
  fireEvent.click(screen.getByText(t.save));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  expect(post).toHaveBeenCalledWith("/api/pets/" + pet.id + "/vaccinations", {
    vaccine_name: "DHPP", administered_at: expect.any(String), medical_record_id: record.id,
  }, { params: { scope: "clinic" } });
});

it.each([
  ["missing", t.noVisitRecord], ["denied", t.clinicForbidden], ["wrong appointment", t.recordError],
  ["wrong pet", t.recordError], ["wrong clinic", t.recordError],
])("blocks a %s medical record", async (reason, message) => {
  const other = { id: crypto.randomUUID(), name: "Other" };
  if (reason === "missing" || reason === "denied") get.mockRejectedValue(new ApiError("error", reason === "missing" ? 404 : 403));
  else get.mockResolvedValue({ data: { data: {
    ...record,
    ...(reason === "wrong appointment" && { appointment_id: other.id }),
    ...(reason === "wrong pet" && { pet: other, pet_id: other.id }),
    ...(reason === "wrong clinic" && { clinic: other, clinic_id: other.id }),
  } } });
  await pickVisit();
  expect(await screen.findByRole("alert")).toHaveTextContent(message);
  expect(screen.queryByText(t.save)).toBeNull();
  expect(post).not.toHaveBeenCalled();
});

it("requires an assigned clinic and clears the selected appointment when switching clinics", async () => {
  const v = { ...visit, clinic: assigned, clinic_id: assigned.id };
  await openPicker([assigned, second], crypto.randomUUID());
  expect(get).toHaveBeenCalledOnce();
  get.mockResolvedValueOnce(list([v])).mockResolvedValueOnce(list([]));
  await chooseClinic(assigned.name);
  fireEvent.click(await screen.findByRole("radio"));
  expect(screen.getByText(t.nextStep)).toBeEnabled();
  await chooseClinic(second.name);
  await screen.findByText(en.visits.empty);
  expect(screen.getByText(t.nextStep)).toBeDisabled();
  expect(get).toHaveBeenLastCalledWith(expect.stringContaining("clinic_id=" + second.id), expect.anything());
});

it("uses the active clinic filter and clears selection on page change", async () => {
  const v = { ...visit, clinic: assigned, clinic_id: assigned.id };
  get.mockResolvedValue(list([v], 6));
  await openPicker([assigned, second], assigned.id);
  fireEvent.click(await screen.findByRole("radio"));
  expect(screen.getByRole("combobox")).toHaveTextContent(assigned.name);
  fireEvent.click(screen.getByText(t.next));
  await screen.findByText("2 / 2");
  expect(screen.getByText(t.nextStep)).toBeDisabled();
  const params = new URL(get.mock.calls.at(-1)![0], location.href).searchParams;
  expect(Object.fromEntries(params)).toMatchObject({ page: "2", limit: "5", clinic_id: assigned.id, status: "COMPLETED" });
});

it("does not load visits for inactive clinics", async () => {
  await openPicker([{ ...assigned, is_active: false }]);
  await screen.findByText(t.noActiveClinic);
  expect(get).toHaveBeenCalledOnce();
});

it("rejects appointments outside the selected clinic", async () => {
  get.mockResolvedValue(list([{ ...visit, clinic: second }]));
  await openPicker();
  expect(await screen.findByRole("alert")).toHaveTextContent(en.visits.error);
  expect(screen.queryByRole("radio")).toBeNull();
});

it("resets selection on date changes and blocks an inverted range", async () => {
  get.mockResolvedValue(list([visit]));
  await openPicker();
  fireEvent.click(await screen.findByRole("radio"));
  fireEvent.click(screen.getByLabelText(en.visits.from_date));
  fireEvent.click((await screen.findAllByText("15", { selector: "button[data-day]" }))[0]);
  await waitFor(() => expect(get).toHaveBeenLastCalledWith(expect.stringMatching(/from_date=\d{4}-\d{2}-15/), expect.anything()));
  expect(screen.getByText(t.nextStep)).toBeDisabled();
  await waitFor(() => expect(document.querySelector("button[data-day]")).toBeNull());
  fireEvent.click(screen.getByLabelText(en.visits.to_date));
  fireEvent.click(await screen.findByText("10", { selector: "button[data-day]" }));
  expect(await screen.findByRole("alert")).toHaveTextContent(en.visits.range);
  expect(screen.queryByRole("radio")).toBeNull();
  expect(get).toHaveBeenCalledTimes(3);
});

it("preserves the draft if changing the appointment is cancelled", async () => {
  get.mockResolvedValue({ data: { data: record } });
  await pickVisit();
  fireEvent.change(await screen.findByLabelText(/Vaccine/), { target: { value: "DHPP" } });
  fireEvent.click(screen.getByText(t.changeVisit));
  await screen.findByRole("alertdialog");
  fireEvent.click(screen.getByText(t.continue));
  await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
  expect(screen.getByLabelText(/Vaccine/)).toHaveValue("DHPP");
  expect(post).not.toHaveBeenCalled();
});
