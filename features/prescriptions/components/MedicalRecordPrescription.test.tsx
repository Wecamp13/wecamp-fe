import { QueryClientProvider } from "@tanstack/react-query";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import axiosClient from "@/api/axios-client";
import queryClient from "@/api/query-client";
import AppointmentMedicalRecordDetail from "@/features/medical-records/components/AppointmentMedicalRecordDetail";
import MedicalRecordDetailPage from "@/features/medical-records/components/MedicalRecordDetailPage";
import { ApiError } from "@/lib/errors";
import en from "@/messages/en.json";
import { useAuthStore } from "@/stores/use-auth-store";
import PrescriptionDetailPage from "./PrescriptionDetailPage";

const RECORD = "7c125d08-1861-476a-a712-0df2bf4d3150";
const APPOINTMENT = "7c125d08-1861-476a-a712-0df2bf4d3151";
const PRESCRIPTION = "d3f6a1b8-4c2e-4f7a-9b50-6a7b8c9d0e01";
const RECORD_URL = `/api/medical-records/${RECORD}`;
const APPOINTMENT_URL = `/api/appointments/${APPOINTMENT}/medical-record`;
const PRESCRIPTION_URL = `${RECORD_URL}/prescription`;
const ITEMS_URL = `/api/prescriptions/${PRESCRIPTION}/items`;

const params = vi.hoisted(() => ({ id: "", medicalRecordId: "" }));

vi.mock("next/navigation", () => ({
  useParams: () => params,
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock("@/api/axios-client", () => ({
  default: { get: vi.fn(), post: vi.fn(), delete: vi.fn() },
}));
vi.mock("@/components/ui/toast", () => ({ toast: { add: vi.fn() } }));
vi.mock("@/features/diagnoses/components/DiagnosisList", () => ({
  default: () => null,
}));

const get = vi.mocked(axiosClient.get);
const post = vi.mocked(axiosClient.post);
const remove = vi.mocked(axiosClient.delete);
const labels = en.prescriptions;

const record = {
  id: RECORD,
  appointment_id: APPOINTMENT,
  appointment_date: "2026-12-20",
  examined_at: "2026-12-20T03:00:00.000Z",
  created_at: "2026-12-20T03:00:00.000Z",
  updated_at: "2026-12-20T03:00:00.000Z",
  examination_notes: "Mild fever",
  treatment_notes: "Rest for a week",
  pet: { id: "pet", name: "Milo", species: "Dog" },
  clinic: { id: "clinic", name: "Milo Clinic" },
  examiner: { id: "examiner", full_name: "Dr. Lan" },
};
const prescription = {
  id: PRESCRIPTION,
  medical_record_id: RECORD,
  instructions: "Give after meals",
  issued_at: "2026-12-24",
};
const items = (...names: string[]) => ({
  items: names.map((name) => ({
    id: name,
    prescription_id: PRESCRIPTION,
    medication_name: name,
    dosage: "250mg",
    frequency: "twice daily",
    duration_days: 7,
    instructions: null,
  })),
  meta: { page: 1, limit: 10, total: names.length, total_pages: 1 },
});

// What the API answers per address. An error is thrown.
let answers: Record<string, unknown>;

function show(page: ReactNode) {
  return render(
    <NextIntlClientProvider locale="en" messages={en} timeZone="UTC">
      <QueryClientProvider client={queryClient}>{page}</QueryClientProvider>
    </NextIntlClientProvider>,
  );
}

const staffPages: [string, string, ReactNode][] = [
  ["admin record", RECORD, <MedicalRecordDetailPage key="1" area="admin" />],
  ["clinic admin record", RECORD, <MedicalRecordDetailPage key="2" area="clinic-admin" />],
  ["admin appointment", APPOINTMENT, <AppointmentMedicalRecordDetail key="3" area="admin" />],
  ["clinic admin appointment", APPOINTMENT, <AppointmentMedicalRecordDetail key="4" area="clinic-admin" />],
];

function showCustomer() {
  params.id = APPOINTMENT;
  show(<AppointmentMedicalRecordDetail area="customer" />);
}

beforeEach(() => {
  params.medicalRecordId = RECORD;
  answers = {
    [RECORD_URL]: record,
    [APPOINTMENT_URL]: record,
    [PRESCRIPTION_URL]: prescription,
    [ITEMS_URL]: items("Amoxicillin"),
  };
  get.mockImplementation(async (url) => {
    const answer = answers[url];
    if (answer instanceof Error) throw answer;
    return { data: { data: answer } };
  });
  useAuthStore.setState({ user: { id: "viewer" } as never });
});

afterEach(() => {
  cleanup();
  queryClient.clear();
  useAuthStore.getState().clearAuth();
  get.mockReset();
  post.mockReset();
  remove.mockReset();
});

describe("staff", () => {
  it.each(staffPages)("shows the prescription in the %s page", async (_name, id, page) => {
    params.id = id;
    show(page);
    expect(await screen.findByText("Amoxicillin")).toBeVisible();
    expect(screen.getByText("Give after meals")).toBeVisible();
    expect(screen.getByText("Rest for a week")).toBeVisible();
  });

  it.each(staffPages)("offers to create one in the %s page", async (_name, id, page) => {
    params.id = id;
    answers[PRESCRIPTION_URL] = null;
    show(page);
    expect(
      await screen.findByRole("button", { name: labels.form.title }),
    ).toBeVisible();
  });

  it("shows a prescription created here on the staff page too", async () => {
    params.id = RECORD;
    answers[PRESCRIPTION_URL] = null;
    post.mockResolvedValue({ data: { data: prescription } });
    const { unmount } = show(<MedicalRecordDetailPage area="admin" />);

    fireEvent.click(
      await screen.findByRole("button", { name: labels.form.title }),
    );
    await screen.findByRole("dialog");
    for (const [label, value] of [
      ["Medicine", "Amoxicillin"],
      ["Dosage", "250mg"],
      ["Frequency", "twice daily"],
      ["Duration", "7"],
    ]) {
      fireEvent.change(
        screen.getByRole("textbox", { name: new RegExp(`^${label}`) }),
        { target: { value } },
      );
    }
    fireEvent.click(screen.getByRole("button", { name: labels.form.create }));
    expect(await screen.findByText("Amoxicillin")).toBeVisible();

    unmount();
    show(<PrescriptionDetailPage area="admin" />);
    expect(await screen.findByText("Give after meals")).toBeVisible();
    expect(screen.queryByText(labels.none)).toBeNull();
  });

  it.each(staffPages)("keeps the medical record after a delete in the %s page", async (_name, id, page) => {
    params.id = id;
    answers[ITEMS_URL] = items();
    remove.mockImplementation(async () => {
      answers[PRESCRIPTION_URL] = null;
      return { data: { data: null } };
    });
    show(page);
    await screen.findByText(labels.items.empty);
    fireEvent.click(screen.getByRole("button", { name: labels.delete.title }));
    fireEvent.click(
      within(await screen.findByRole("alertdialog")).getByRole("button", {
        name: labels.delete.submit,
      }),
    );

    expect(await screen.findByText(labels.none)).toBeVisible();
    expect(screen.queryByText("Give after meals")).toBeNull();
    expect(screen.getByText("Rest for a week")).toBeVisible();
  });
});

describe("customer", () => {
  it("reads the prescription without action buttons", async () => {
    showCustomer();
    expect(await screen.findByText("Amoxicillin")).toBeVisible();
    expect(screen.queryByRole("button", { name: labels.form.title })).toBeNull();
  });

  it("sees that there is no prescription, without a create button", async () => {
    answers[PRESCRIPTION_URL] = null;
    showCustomer();
    expect(await screen.findByText(labels.none)).toBeVisible();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("sees a prescription without medicines", async () => {
    answers[ITEMS_URL] = items();
    showCustomer();
    expect(await screen.findByText(labels.items.empty)).toBeVisible();
    expect(screen.getByText("Give after meals")).toBeVisible();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it.each([
    ["prescription", PRESCRIPTION_URL, labels.detail.error],
    ["medicines", ITEMS_URL, labels.items.error],
  ])("keeps the medical record when the %s fails", async (_name, url, message) => {
    const answer = answers[url];
    answers[url] = new ApiError("failure", 409);
    showCustomer();
    expect(await screen.findByRole("alert")).toHaveTextContent(message);
    expect(screen.getByText("Mild fever")).toBeVisible();
    expect(screen.getByText("Rest for a week")).toBeVisible();

    answers[url] = answer;
    fireEvent.click(screen.getByRole("button", { name: labels.retry }));
    expect(await screen.findByText("Amoxicillin")).toBeVisible();
    await waitFor(() => expect(screen.queryByRole("alert")).toBeNull());
  });
});
