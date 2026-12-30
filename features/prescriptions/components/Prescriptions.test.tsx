import { QueryClientProvider } from "@tanstack/react-query";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import axiosClient from "@/api/axios-client";
import queryClient from "@/api/query-client";
import { toast } from "@/components/ui/toast";
import { today } from "@/features/appointments/schemas/create-appointment.schema";
import type { MedicalRecordArea } from "@/features/medical-records/types/medical-record.types";
import { ApiError } from "@/lib/errors";
import en from "@/messages/en.json";
import vietnamese from "@/messages/vi.json";
import { useAuthStore } from "@/stores/use-auth-store";
import PrescriptionDetailPage from "./PrescriptionDetailPage";
import PrescriptionListPage from "./PrescriptionListPage";
import { PrescriptionView } from "./PrescriptionView";

vi.mock("next/navigation", async () => {
  const { useSyncExternalStore } = await import("react");
  const navigate = (url: string) => {
    window.history.pushState(null, "", url);
    window.dispatchEvent(new PopStateEvent("popstate"));
  };
  const router = { push: navigate, replace: navigate };
  return {
    useRouter: () => router,
    useParams: () => ({
      medicalRecordId: window.location.pathname.split("/").at(-1),
    }),
    useSearchParams() {
      const query = useSyncExternalStore(
        (listener) => {
          window.addEventListener("popstate", listener);
          return () => window.removeEventListener("popstate", listener);
        },
        () => window.location.search,
      );
      return new URLSearchParams(query);
    },
  };
});
vi.mock("@/api/axios-client", () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}));
vi.mock("@/components/ui/toast", () => ({ toast: { add: vi.fn() } }));

const get = vi.mocked(axiosClient.get);
const post = vi.mocked(axiosClient.post);
const patch = vi.mocked(axiosClient.patch);
const remove = vi.mocked(axiosClient.delete);
const addToast = vi.mocked(toast.add);
const labels = en.prescriptions;

const FIRST = "7c125d08-1861-476a-a712-0df2bf4d3150";
const SECOND = "7c125d08-1861-476a-a712-0df2bf4d3151";
const PRESCRIPTION = "d3f6a1b8-4c2e-4f7a-9b50-6a7b8c9d0e01";
const LIST = "/api/medical-records";
const ITEMS = `/api/prescriptions/${PRESCRIPTION}/items`;
const recordUrl = (id: string) => `${LIST}/${id}`;
const prescriptionUrl = (id: string) => `${LIST}/${id}/prescription`;

const listRow = (id: string) => ({ id, appointment_date: "2026-12-20" });
const details = (id: string, pet: string) => ({
  ...listRow(id),
  pet: { id: "pet", name: pet, species: "Dog" },
  clinic: { id: "clinic", name: `${pet} Clinic` },
  examiner: { id: "examiner", full_name: "Dr. Lan" },
});
const prescription = {
  id: PRESCRIPTION,
  medical_record_id: FIRST,
  instructions: "Give after meals",
  issued_at: "2026-12-24",
};
const medicine = (index: number) => ({
  id: `item-${index}`,
  prescription_id: PRESCRIPTION,
  medication_name: `Medicine ${index}`,
  dosage: "250mg",
  frequency: "twice daily",
  duration_days: index,
  instructions: null,
});
const page = (items: unknown[], total = items.length, limit = 10) => ({
  items,
  meta: { page: 1, limit, total, total_pages: Math.ceil(total / limit) },
});

// What the API answers per address. An error is thrown.
let answers: Record<string, unknown>;

const calls = (url: string) => get.mock.calls.filter(([to]) => to === url);

function signIn(id = "viewer") {
  useAuthStore.getState().setSession(
    {
      id, email: "", full_name: "", phone: "", avatar_url: null,
      created_at: "", updated_at: "", roles: ["ADMIN"],
    },
    ["ADMIN"],
  );
}

function show(url: string, locale: "en" | "vi" = "en") {
  window.history.replaceState(null, "", url);
  const area = url.split("/")[1] as MedicalRecordArea;
  const isList = /\/prescriptions(\?|$)/.test(url);
  render(
    <NextIntlClientProvider
      locale={locale}
      messages={locale === "vi" ? vietnamese : en}
      // West of UTC, where a converted calendar day would move back by one.
      timeZone="America/Los_Angeles"
    >
      <QueryClientProvider client={queryClient}>
        {isList ? (
          <PrescriptionListPage area={area} />
        ) : (
          <PrescriptionDetailPage area={area} />
        )}
      </QueryClientProvider>
    </NextIntlClientProvider>,
  );
}

const rowOf = async (text: string) => {
  const row = (await screen.findByText(text)).closest("tr");
  if (!row) throw new Error(`No row for ${text}`);
  return within(row);
};

beforeEach(() => {
  answers = {
    [LIST]: page([listRow(FIRST), listRow(SECOND)]),
    [recordUrl(FIRST)]: details(FIRST, "Milo"),
    [recordUrl(SECOND)]: details(SECOND, "Luna"),
    [prescriptionUrl(FIRST)]: prescription,
    [prescriptionUrl(SECOND)]: null,
    [ITEMS]: page([medicine(1), medicine(7)]),
  };
  get.mockImplementation(async (url) => {
    const answer = answers[url];
    if (answer instanceof Error) throw answer;
    return { data: { data: answer } };
  });
  signIn();
});

afterEach(() => {
  cleanup();
  queryClient.clear();
  useAuthStore.getState().clearAuth();
  get.mockReset();
  post.mockReset();
  patch.mockReset();
  remove.mockReset();
  addToast.mockReset();
});

describe("list", () => {
  it.each(["admin", "clinic-admin"] as const)(
    "shows rows with and without a prescription in %s",
    async (area) => {
      show(`/${area}/prescriptions`);
      expect(screen.getByRole("status")).toHaveTextContent(labels.loading);

      const first = await rowOf("Milo");
      expect(first.getByText("Milo Clinic")).toBeVisible();
      expect(first.getByText("Dec 20, 2026")).toBeVisible();
      expect(await first.findByText("Dec 24, 2026")).toBeVisible();
      expect(first.getByRole("link")).toHaveAttribute(
        "href",
        `/${area}/prescriptions/${FIRST}`,
      );
      expect((await rowOf("Luna")).getByText(labels.none)).toBeVisible();

      expect(calls(LIST)[0][1]).toMatchObject({
        params: {
          page: 1,
          limit: 10,
          sort_by: "appointment_date",
          sort_order: "DESC",
        },
      });
      for (const [, config] of get.mock.calls) {
        expect(config).toMatchObject({ skipErrorToast: true });
      }
    },
  );

  it("keeps a failure in its own row and retries only that row", async () => {
    answers[prescriptionUrl(FIRST)] = new ApiError("failure", 409);
    show("/admin/prescriptions");

    const first = await rowOf("Milo");
    expect(await first.findByRole("alert")).toHaveTextContent(labels.row_error);
    expect((await rowOf("Luna")).queryByRole("alert")).toBeNull();

    answers[prescriptionUrl(FIRST)] = prescription;
    fireEvent.click(first.getByRole("button", { name: labels.retry }));

    expect(await screen.findByText("Dec 24, 2026")).toBeVisible();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(calls(prescriptionUrl(FIRST))).toHaveLength(2);
    expect(calls(prescriptionUrl(SECOND))).toHaveLength(1);
    expect(calls(recordUrl(FIRST))).toHaveLength(1);
  });

  it("changes page in the address and carries it to the details", async () => {
    answers[LIST] = page([listRow(FIRST)], 11);
    show("/admin/prescriptions");
    await screen.findByText("Milo");

    answers[LIST] = page([listRow(SECOND)], 11);
    fireEvent.click(screen.getByRole("button", { name: "Go to next page" }));

    const row = await rowOf("Luna");
    expect(window.location.search).toBe("?page=2");
    expect(calls(LIST).at(-1)?.[1]).toMatchObject({ params: { page: 2 } });
    expect(row.getByRole("link")).toHaveAttribute(
      "href",
      `/admin/prescriptions/${SECOND}?page=2`,
    );
  });

  it("moves to the last page when the address is past it", async () => {
    show("/admin/prescriptions?page=9");
    await screen.findByText("Milo");
    expect(window.location.search).toBe("");
  });

  it("shows an empty message", async () => {
    answers[LIST] = page([]);
    show("/admin/prescriptions");
    expect(await screen.findByText(labels.empty)).toBeVisible();
  });

  it("recovers from a failed list", async () => {
    answers[LIST] = new ApiError("failure", 409);
    show("/admin/prescriptions");
    expect(await screen.findByRole("alert")).toHaveTextContent(labels.error);

    answers[LIST] = page([listRow(FIRST)]);
    fireEvent.click(screen.getByRole("button", { name: labels.retry }));
    expect(await screen.findByText("Milo")).toBeVisible();
  });

  it("never shows one account's rows to another", async () => {
    show("/admin/prescriptions");
    await screen.findByText("Milo");

    answers[LIST] = page([]);
    act(() => signIn("second"));
    expect(screen.queryByText("Milo")).toBeNull();
    expect(await screen.findByText(labels.empty)).toBeVisible();
  });
});

describe("details", () => {
  const url = `/admin/prescriptions/${FIRST}`;

  it("shows the visit, the prescription and its medicines", async () => {
    show(`${url}?page=2`);
    expect(screen.getByRole("status")).toBeInTheDocument();

    expect(await screen.findByText("Medicine 7")).toBeVisible();
    for (const text of [
      "Milo", "Milo Clinic", "Dec 20, 2026", "Dr. Lan",
      "Dec 24, 2026", "Give after meals", "1 day", "7 days",
    ]) {
      expect(screen.getByText(text)).toBeVisible();
    }
    expect(
      screen.getByRole("link", { name: labels.detail.back }),
    ).toHaveAttribute("href", "/admin/prescriptions?page=2");
  });

  it("changes the page of medicines", async () => {
    answers[ITEMS] = page([medicine(1)], 11);
    show(url);
    await screen.findByText("Medicine 1");

    answers[ITEMS] = page([medicine(11)], 11);
    fireEvent.click(screen.getByRole("button", { name: "Go to next page" }));
    expect(await screen.findByText("Medicine 11")).toBeVisible();
    expect(calls(ITEMS).at(-1)?.[1]).toMatchObject({
      params: {
        page: 2,
        limit: 10,
        sort_by: "medication_name",
        sort_order: "ASC",
      },
    });
  });

  it("does not ask for medicines without a prescription", async () => {
    answers[prescriptionUrl(FIRST)] = null;
    show(url);
    expect(await screen.findByText(labels.none)).toBeVisible();
    expect(calls(ITEMS)).toHaveLength(0);
  });

  it("keeps a prescription without medicines visible", async () => {
    answers[ITEMS] = page([]);
    show(url, "vi");
    expect(
      await screen.findByText(vietnamese.prescriptions.items.empty),
    ).toBeVisible();
    expect(screen.getByText("Give after meals")).toBeVisible();
    expect(screen.queryByText(vietnamese.prescriptions.none)).toBeNull();
  });

  it("rejects an invalid id without a request", () => {
    show("/admin/prescriptions/invalid");
    expect(screen.getByRole("alert")).toHaveTextContent(
      labels.detail.not_found,
    );
    expect(get).not.toHaveBeenCalled();
  });

  it.each([
    ["medical record", recordUrl(FIRST)],
    ["prescription", prescriptionUrl(FIRST)],
    ["medicines", ITEMS],
  ])("offers no retry when the %s is not found", async (_name, failing) => {
    answers[failing] = new ApiError("missing", 404);
    show(url);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      labels.detail.not_found,
    );
    expect(screen.queryByRole("button", { name: labels.retry })).toBeNull();
    expect(calls(failing)).toHaveLength(1);
  });

  it.each([
    ["medical record", recordUrl(FIRST), labels.detail.error],
    ["prescription", prescriptionUrl(FIRST), labels.detail.error],
    ["medicines", ITEMS, labels.items.error],
  ])("retries after the %s failed", async (_name, failing, message) => {
    const answer = answers[failing];
    answers[failing] = new ApiError("failure", 409);
    show(url);
    expect(await screen.findByRole("alert")).toHaveTextContent(message);

    answers[failing] = answer;
    fireEvent.click(screen.getByRole("button", { name: labels.retry }));
    expect(await screen.findByText("Medicine 1")).toBeVisible();
    await waitFor(() => expect(screen.queryByRole("alert")).toBeNull());
  });
});

describe("create", () => {
  const url = `/admin/prescriptions/${FIRST}`;
  const form = labels.form;

  const type = (label: string, value: string, index = 0) =>
    fireEvent.change(
      screen.getAllByRole("textbox", { name: new RegExp(`^${label}`) })[index],
      { target: { value } },
    );
  function fillMedicine(index = 0, days = "7") {
    type("Medicine", `Medicine ${index + 1}`, index);
    type("Dosage", "250mg", index);
    type("Frequency", "twice daily", index);
    type("Duration", days, index);
  }
  const save = () =>
    fireEvent.click(screen.getByRole("button", { name: form.create }));
  async function open() {
    answers[prescriptionUrl(FIRST)] = null;
    show(url);
    fireEvent.click(await screen.findByRole("button", { name: form.title }));
    await screen.findByRole("dialog");
  }
  const sent = {
    medication_name: "Medicine 1",
    dosage: "250mg",
    frequency: "twice daily",
    duration_days: 7,
    instructions: null,
  };

  beforeEach(() => {
    post.mockResolvedValue({ data: { data: prescription } });
  });

  it("creates with one medicine and shows it", async () => {
    await open();
    expect(screen.getByLabelText(/^Issue date/)).toHaveTextContent(/\d{2}\/\d{2}\/\d{4}/);
    expect(screen.getByRole("button", { name: "Remove medicine 1" })).toBeDisabled();

    fillMedicine();
    type("General instructions", "  Give with food. ");
    save();

    expect(await screen.findByText("Medicine 7")).toBeVisible();
    expect(post).toHaveBeenCalledExactlyOnceWith(
      prescriptionUrl(FIRST),
      { issued_at: today(), instructions: "Give with food.", items: [sent] },
      { skipErrorToast: true },
    );
    expect(addToast).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ type: "success", description: form.success }),
    );
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("creates with several medicines and removes the right one", async () => {
    await open();
    for (const index of [0, 1, 2]) {
      if (index) {
        fireEvent.click(screen.getByRole("button", { name: form.add_medicine }));
      }
      fillMedicine(index);
    }
    fireEvent.click(screen.getByRole("button", { name: "Remove medicine 2" }));
    save();

    await waitFor(() => expect(post).toHaveBeenCalledOnce());
    expect(post.mock.calls[0][1]).toMatchObject({
      items: [sent, { ...sent, medication_name: "Medicine 3" }],
    });
  });

  it("requires the medicine fields and refuses spaces only", async () => {
    await open();
    type("Dosage", "   ");
    save();
    expect(await screen.findAllByText(form.required)).toHaveLength(4);

    fireEvent.click(screen.getByLabelText(/^Issue date/));
    fireEvent.click(screen.getByText(form.clearDate));
    expect(await screen.findByText(form.date_invalid)).toBeVisible();
    expect(post).not.toHaveBeenCalled();
  });

  it.each(["0", "1.5", "1e2", "-1", "2147483648"])(
    "refuses a duration of %s",
    async (days) => {
      await open();
      fillMedicine(0, days);
      save();
      expect(
        await screen.findByText("Enter a whole number from 1 to 2147483647."),
      ).toBeVisible();
      expect(post).not.toHaveBeenCalled();
    },
  );

  it.each([400, 2147483647])("accepts a duration of %s", async (days) => {
    await open();
    fillMedicine(0, String(days));
    save();
    await waitFor(() => expect(post).toHaveBeenCalledOnce());
    expect(post.mock.calls[0][1]).toMatchObject({
      items: [{ duration_days: days }],
    });
  });

  it("sends one request for a double click and stays open while saving", async () => {
    let finish: (response: unknown) => void = () => {};
    post.mockReturnValue(new Promise((resolve) => (finish = resolve)));
    await open();
    fillMedicine();
    save();
    save();

    expect(await screen.findByRole("button", { name: form.saving })).toBeDisabled();
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    expect(screen.getByRole("dialog")).toBeVisible();
    expect(post).toHaveBeenCalledOnce();

    finish({ data: { data: prescription } });
    expect(await screen.findByText("Medicine 7")).toBeVisible();
  });

  it("shows the existing prescription after a conflict", async () => {
    await open();
    post.mockRejectedValue(new ApiError("exists", 409));
    answers[prescriptionUrl(FIRST)] = prescription;
    fillMedicine();
    save();

    expect(await screen.findByText("Medicine 7")).toBeVisible();
    expect(addToast).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ description: form.already_exists }),
    );
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it.each([
    [400, "Reason from the API", "Reason from the API"],
    [403, "Reason from the API", "Reason from the API"],
    [404, "Reason from the API", "Reason from the API"],
    [500, "Internal server error", form.error],
  ])("keeps the form after a %s and saves again", async (status, message, shown) => {
    await open();
    post.mockRejectedValueOnce(new ApiError(message, status));
    fillMedicine();
    save();

    expect(await screen.findByRole("alert")).toHaveTextContent(shown);
    expect(screen.getByDisplayValue("Medicine 1")).toBeVisible();

    save();
    expect(await screen.findByText("Medicine 7")).toBeVisible();
    expect(post).toHaveBeenCalledTimes(2);
  });

  it("starts empty again after the form was closed", async () => {
    await open();
    fillMedicine();
    fireEvent.click(screen.getByRole("button", { name: form.cancel }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());

    fireEvent.click(screen.getByRole("button", { name: form.title }));
    await screen.findByRole("dialog");
    expect(screen.queryByDisplayValue("Medicine 1")).toBeNull();
  });

  it("creates from a list row, updates it and opens the details", async () => {
    show("/clinic-admin/prescriptions?limit=20");
    const row = await rowOf("Luna");
    expect((await rowOf("Milo")).queryByRole("button")).toBeNull();
    fireEvent.click(
      await row.findByRole("button", {
        name: "Create prescription for Luna, visit on Dec 20, 2026",
      }),
    );
    await screen.findByRole("dialog");
    fillMedicine();
    save();

    await waitFor(() =>
      expect(window.location.pathname + window.location.search).toBe(
        `/clinic-admin/prescriptions/${SECOND}?limit=20`,
      ),
    );
    expect(post.mock.calls[0][0]).toBe(prescriptionUrl(SECOND));
    expect(await screen.findAllByText("Dec 24, 2026")).toHaveLength(2);
    expect(screen.queryByText(labels.none)).toBeNull();
  });

  it("has no create button in read-only mode", async () => {
    answers[prescriptionUrl(FIRST)] = null;
    render(
      <NextIntlClientProvider locale="en" messages={en}>
        <QueryClientProvider client={queryClient}>
          <PrescriptionView viewerId="viewer" medicalRecordId={FIRST} />
        </QueryClientProvider>
      </NextIntlClientProvider>,
    );
    expect(await screen.findByText(labels.none)).toBeVisible();
    expect(screen.queryByRole("button")).toBeNull();
  });
});

describe("add medicine", () => {
  const url = `/admin/prescriptions/${FIRST}`;
  const add = labels.add_medicine;
  const form = labels.form;

  const type = (label: string, value: string) =>
    fireEvent.change(
      screen.getByRole("textbox", { name: new RegExp(`^${label}`) }),
      { target: { value } },
    );
  function fill() {
    type("Medicine", " Medicine 3 ");
    type("Dosage", "250mg");
    type("Frequency", "twice daily");
    type("Duration", "3");
  }
  const save = () =>
    fireEvent.click(screen.getByRole("button", { name: add.submit }));
  async function open(address = url) {
    show(address);
    fireEvent.click(await screen.findByRole("button", { name: add.title }));
    await screen.findByRole("dialog");
  }

  beforeEach(() => {
    post.mockImplementation(async () => {
      answers[ITEMS] = page([medicine(1), medicine(3), medicine(7)]);
      return { data: { data: medicine(3) } };
    });
  });

  it.each(["admin", "clinic-admin"])("adds a medicine in %s", async (area) => {
    await open(`/${area}/prescriptions/${FIRST}`);
    fill();
    save();

    expect(await screen.findByText("Medicine 3")).toBeVisible();
    expect(post).toHaveBeenCalledExactlyOnceWith(
      ITEMS,
      {
        medication_name: "Medicine 3",
        dosage: "250mg",
        frequency: "twice daily",
        duration_days: 3,
        instructions: null,
      },
      { skipErrorToast: true },
    );
    expect(addToast).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ type: "success", description: add.success }),
    );
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("adds to a prescription without medicines", async () => {
    answers[ITEMS] = page([]);
    await open();
    fill();
    type("Instructions", "Give after meals.");
    save();

    expect(await screen.findByText("Medicine 3")).toBeVisible();
    expect(post.mock.calls[0][1]).toMatchObject({
      instructions: "Give after meals.",
    });
    expect(screen.queryByText(labels.items.empty)).toBeNull();
    expect(screen.getAllByRole("button", { name: add.title })).toHaveLength(1);
  });

  it("requires the medicine fields and a valid duration", async () => {
    await open();
    type("Dosage", "   ");
    save();
    expect(await screen.findAllByText(form.required)).toHaveLength(4);

    type("Duration", "1.5");
    expect(
      await screen.findByText("Enter a whole number from 1 to 2147483647."),
    ).toBeVisible();
    expect(post).not.toHaveBeenCalled();
  });

  it("sends one request for a double click and stays open while saving", async () => {
    let finish: (response: unknown) => void = () => {};
    post.mockReturnValue(new Promise((resolve) => (finish = resolve)));
    await open();
    fill();
    save();
    save();

    expect(await screen.findByRole("button", { name: form.saving })).toBeDisabled();
    expect(screen.getByRole("button", { name: form.cancel })).toBeDisabled();
    expect(screen.queryByRole("button", { name: "Close" })).toBeNull();
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    expect(screen.getByRole("dialog")).toBeVisible();
    expect(post).toHaveBeenCalledOnce();

    finish({ data: { data: medicine(3) } });
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it.each([
    ["was deleted", null, labels.none],
    ["is out of reach", new ApiError("missing", 404), labels.detail.not_found],
  ])("refreshes the page when the prescription %s", async (_name, answer, shown) => {
    await open();
    post.mockRejectedValue(new ApiError("missing", 404));
    answers[prescriptionUrl(FIRST)] = answer;
    fill();
    save();

    expect(await screen.findByText(shown)).toBeVisible();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.queryByText("Medicine 1")).toBeNull();
    expect(addToast).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ type: "info", description: add.not_found }),
    );
  });

  it.each([
    [400, "Reason from the API", "Reason from the API"],
    [403, "Reason from the API", "Reason from the API"],
    [500, "Internal server error", add.error],
  ])("keeps the form after a %s and saves again", async (status, message, shown) => {
    await open();
    post.mockRejectedValueOnce(new ApiError(message, status));
    fill();
    save();

    expect(await screen.findByRole("alert")).toHaveTextContent(shown);
    expect(screen.getByDisplayValue("250mg")).toBeVisible();

    save();
    expect(await screen.findByText("Medicine 3")).toBeVisible();
    expect(post).toHaveBeenCalledTimes(2);
  });

  it("says that the list is out of date when it cannot be refreshed", async () => {
    await open();
    post.mockImplementation(async () => {
      answers[ITEMS] = new ApiError("failure", 409);
      return { data: { data: medicine(3) } };
    });
    fill();
    save();
    expect(await screen.findByText(labels.items.error)).toBeVisible();

    answers[ITEMS] = page([medicine(1), medicine(3)]);
    fireEvent.click(await screen.findByRole("button", { name: labels.retry }));
    expect(await screen.findByText("Medicine 3")).toBeVisible();
    expect(screen.queryByText(labels.items.error)).toBeNull();
  });

  it("starts empty again after the dialog was closed", async () => {
    await open();
    fill();
    fireEvent.click(screen.getByRole("button", { name: form.cancel }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());

    fireEvent.click(screen.getByRole("button", { name: add.title }));
    await screen.findByRole("dialog");
    expect(screen.queryByDisplayValue("250mg")).toBeNull();
  });

  it.each([
    ["with medicines", page([medicine(1)]), "Medicine 1"],
    ["without medicines", page([]), labels.items.empty],
  ])("has no add button in read-only mode %s", async (_name, items, text) => {
    answers[ITEMS] = items;
    render(
      <NextIntlClientProvider locale="en" messages={en}>
        <QueryClientProvider client={queryClient}>
          <PrescriptionView viewerId="viewer" medicalRecordId={FIRST} />
        </QueryClientProvider>
      </NextIntlClientProvider>,
    );
    expect(await screen.findByText(text)).toBeVisible();
    expect(screen.queryByRole("button", { name: add.title })).toBeNull();
  });
});

describe("edit", () => {
  const url = `/admin/prescriptions/${FIRST}`;
  const edit = labels.edit;
  const form = labels.form;

  const date = () => screen.getByLabelText(/^Issue date/);
  const instructions = () =>
    screen.getByRole("textbox", { name: form.general_instructions });
  const type = (field: HTMLElement, value: string) =>
    fireEvent.change(field, { target: { value } });
  const setDate = (day: string) => {
    fireEvent.click(date());
    fireEvent.click(screen.getByText(day, { selector: "button[data-day]" }));
  };
  const clearDate = () => {
    fireEvent.click(date());
    fireEvent.click(screen.getByText(form.clearDate));
  };
  const saveButton = () => screen.getByRole("button", { name: edit.submit });
  const save = () => fireEvent.click(saveButton());
  async function open(address = url) {
    show(address);
    fireEvent.click(await screen.findByRole("button", { name: edit.title }));
    await screen.findByRole("dialog");
  }

  beforeEach(() => {
    patch.mockImplementation(async (_url, body) => ({
      data: { data: { ...prescription, ...(body as object) } },
    }));
  });

  it.each(["admin", "clinic-admin"])("opens with the current values in %s", async (area) => {
    await open(`/${area}/prescriptions/${FIRST}`);
    expect(date()).toHaveTextContent("24/12/2026");
    expect(instructions()).toHaveValue("Give after meals");
    expect(saveButton()).toBeDisabled();
  });

  it.each([
    ["the date", () => setDate("25"), { issued_at: "2026-12-25" }, "Dec 25, 2026"],
    ["the instructions", () => type(instructions(), " Give at night "), { instructions: "Give at night" }, "Give at night"],
    ["cleared instructions", () => type(instructions(), "  "), { instructions: null }, labels.detail.no_instructions],
  ])("sends only %s and shows it", async (_name, change, body, shown) => {
    await open();
    change();
    save();

    expect(await screen.findByText(shown)).toBeVisible();
    expect(patch).toHaveBeenCalledExactlyOnceWith(
      `/api/prescriptions/${PRESCRIPTION}`,
      body,
      { skipErrorToast: true },
    );
    expect(addToast).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ type: "success", description: edit.success }),
    );
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("sends both fields when both changed", async () => {
    await open();
    setDate("25");
    type(instructions(), "Give at night");
    save();
    await screen.findByText("Give at night");
    expect(patch.mock.calls[0][1]).toEqual({
      issued_at: "2026-12-25",
      instructions: "Give at night",
    });
  });

  it("cannot save without a real change", async () => {
    await open();
    type(instructions(), " Give after meals ");
    expect(saveButton()).toBeDisabled();

    setDate("25");
    expect(saveButton()).toBeEnabled();
    setDate("24");
    expect(saveButton()).toBeDisabled();
  });

  it("refuses an empty date", async () => {
    await open();
    clearDate();
    save();
    expect(await screen.findByText(form.date_invalid)).toBeVisible();
    expect(patch).not.toHaveBeenCalled();
  });

  it("does not send back a value that someone else changed meanwhile", async () => {
    await open();
    answers[prescriptionUrl(FIRST)] = {
      ...prescription,
      instructions: "Changed elsewhere",
    };
    await act(() => queryClient.invalidateQueries());
    expect(await screen.findByText("Changed elsewhere")).toBeInTheDocument();

    setDate("25");
    save();
    await waitFor(() => expect(patch).toHaveBeenCalledOnce());
    expect(patch.mock.calls[0][1]).toEqual({ issued_at: "2026-12-25" });
  });

  it("works for a prescription without medicines", async () => {
    answers[ITEMS] = page([]);
    await open();
    type(instructions(), "Give at night");
    save();
    expect(await screen.findByText("Give at night")).toBeVisible();
  });

  it("sends one request for a double click and stays open while saving", async () => {
    let finish: (response: unknown) => void = () => {};
    patch.mockReturnValue(new Promise((resolve) => (finish = resolve)));
    await open();
    setDate("25");
    save();
    save();

    expect(await screen.findByRole("button", { name: form.saving })).toBeDisabled();
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    expect(screen.getByRole("dialog")).toBeVisible();
    expect(patch).toHaveBeenCalledOnce();

    finish({ data: { data: prescription } });
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("refreshes the page when the prescription no longer exists", async () => {
    await open();
    patch.mockRejectedValue(new ApiError("missing", 404));
    answers[prescriptionUrl(FIRST)] = null;
    setDate("25");
    save();

    expect(await screen.findByText(labels.none)).toBeVisible();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(addToast).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ type: "info", description: edit.not_found }),
    );
  });

  it.each([
    [400, "Reason from the API", "Reason from the API"],
    [403, "Reason from the API", "Reason from the API"],
    [500, "Internal server error", edit.error],
  ])("keeps the form after a %s and saves again", async (status, message, shown) => {
    await open();
    patch.mockRejectedValueOnce(new ApiError(message, status));
    type(instructions(), "Give at night");
    save();

    expect(await screen.findByRole("alert")).toHaveTextContent(shown);
    expect(instructions()).toHaveValue("Give at night");

    save();
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(patch).toHaveBeenCalledTimes(2);
  });

  it("drops unsaved changes when the dialog is cancelled", async () => {
    await open();
    type(instructions(), "Give at night");
    fireEvent.click(screen.getByRole("button", { name: form.cancel }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());

    fireEvent.click(screen.getByRole("button", { name: edit.title }));
    await screen.findByRole("dialog");
    expect(instructions()).toHaveValue("Give after meals");
  });

  it("has no edit button in read-only mode", async () => {
    render(
      <NextIntlClientProvider locale="en" messages={en}>
        <QueryClientProvider client={queryClient}>
          <PrescriptionView viewerId="viewer" medicalRecordId={FIRST} />
        </QueryClientProvider>
      </NextIntlClientProvider>,
    );
    expect(await screen.findByText("Medicine 1")).toBeVisible();
    expect(screen.queryByRole("button", { name: edit.title })).toBeNull();
  });
});

describe("edit medicine", () => {
  const url = `/admin/prescriptions/${FIRST}`;
  const edit = labels.edit_medicine;
  const form = labels.form;
  const stored = { ...medicine(1), instructions: "Give after meals." };

  const field = (label: string) =>
    screen.getByRole("textbox", { name: new RegExp(`^${label}`) });
  const type = (label: string, value: string) =>
    fireEvent.change(field(label), { target: { value } });
  const saveButton = () => screen.getByRole("button", { name: edit.submit });
  const save = () => fireEvent.click(saveButton());
  const pressEdit = async (name = "Medicine 1") => {
    fireEvent.click(await screen.findByRole("button", { name: `Edit ${name}` }));
    await screen.findByRole("dialog");
  };
  async function open(address = url) {
    show(address);
    await pressEdit();
  }

  beforeEach(() => {
    answers[ITEMS] = page([stored, medicine(7)]);
    patch.mockImplementation(async (_url, body) => {
      const updated = { ...stored, ...(body as object) };
      answers[ITEMS] = page([updated, medicine(7)]);
      return { data: { data: updated } };
    });
  });

  it.each(["admin", "clinic-admin"])("opens with the values of the row in %s", async (area) => {
    await open(`/${area}/prescriptions/${FIRST}`);
    expect(field("Medicine")).toHaveValue("Medicine 1");
    expect(field("Dosage")).toHaveValue("250mg");
    expect(field("Frequency")).toHaveValue("twice daily");
    expect(field("Duration")).toHaveValue("1");
    expect(field("Instructions")).toHaveValue("Give after meals.");
    expect(saveButton()).toBeDisabled();
  });

  it.each([
    ["the name", "Medicine", " Zinc ", { medication_name: "Zinc" }, "Zinc", edit.success_renamed],
    ["the dosage", "Dosage", "500mg", { dosage: "500mg" }, "500mg", edit.success],
    ["the frequency", "Frequency", "once", { frequency: "once" }, "once", edit.success],
    ["the duration", "Duration", "30", { duration_days: 30 }, "30 days", edit.success],
    ["cleared instructions", "Instructions", "  ", { instructions: null }, "250mg", edit.success],
  ])("sends only %s and shows it", async (_name, label, value, body, shown, message) => {
    await open();
    type(label, value);
    save();

    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect((await screen.findAllByText(shown))[0]).toBeVisible();
    if (label === "Instructions") {
      expect(screen.queryByText("Give after meals.")).toBeNull();
    }
    expect(patch).toHaveBeenCalledExactlyOnceWith(
      "/api/prescription-items/item-1",
      body,
      { skipErrorToast: true },
    );
    expect(addToast).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ type: "success", description: message }),
    );
  });

  it("cannot save without a real change", async () => {
    await open();
    type("Dosage", " 250mg ");
    type("Duration", "01");
    expect(saveButton()).toBeDisabled();

    type("Dosage", "500mg");
    expect(saveButton()).toBeEnabled();
    type("Dosage", "250mg");
    expect(saveButton()).toBeDisabled();
  });

  it.each(["0", "1.5", "2147483648", "abc"])("refuses the duration %s", async (value) => {
    await open();
    type("Duration", value);
    save();
    expect(
      await screen.findByText("Enter a whole number from 1 to 2147483647."),
    ).toBeVisible();
    expect(patch).not.toHaveBeenCalled();
  });

  it("requires the medicine fields", async () => {
    await open();
    for (const label of ["Medicine", "Dosage", "Frequency", "Duration"]) {
      type(label, " ");
    }
    save();
    expect(await screen.findAllByText(form.required)).toHaveLength(4);
    expect(patch).not.toHaveBeenCalled();
  });

  it("never shows the values of the medicine that was opened before", async () => {
    await open();
    type("Dosage", "999mg");
    fireEvent.click(screen.getByRole("button", { name: form.cancel }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());

    await pressEdit("Medicine 7");
    expect(field("Medicine")).toHaveValue("Medicine 7");
    expect(field("Dosage")).toHaveValue("250mg");
    expect(field("Duration")).toHaveValue("7");
    expect(field("Instructions")).toHaveValue("");
  });

  it("does not send back a value that someone else changed meanwhile", async () => {
    await open();
    answers[ITEMS] = page([{ ...stored, frequency: "hourly" }, medicine(7)]);
    await act(() => queryClient.invalidateQueries());
    expect(await screen.findByText("hourly")).toBeInTheDocument();

    type("Dosage", "500mg");
    save();
    await waitFor(() => expect(patch).toHaveBeenCalledOnce());
    expect(patch.mock.calls[0][1]).toEqual({ dosage: "500mg" });
  });

  it("sends one request for a double click and stays open while saving", async () => {
    let finish: (response: unknown) => void = () => {};
    patch.mockReturnValue(new Promise((resolve) => (finish = resolve)));
    await open();
    type("Dosage", "500mg");
    save();
    save();

    expect(await screen.findByRole("button", { name: form.saving })).toBeDisabled();
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    expect(screen.getByRole("dialog")).toBeVisible();
    expect(patch).toHaveBeenCalledOnce();

    finish({ data: { data: stored } });
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("says that a removed medicine is gone and refreshes the list", async () => {
    await open();
    patch.mockRejectedValue(new ApiError("missing", 404));
    answers[ITEMS] = page([medicine(7)]);
    type("Dosage", "500mg");
    save();

    await waitFor(() => expect(screen.queryByText("Medicine 1")).toBeNull());
    expect(await screen.findByText("Medicine 7")).toBeVisible();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(addToast).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ type: "info", description: edit.not_found }),
    );
  });

  it.each([
    ["was deleted", null, labels.none],
    ["is out of reach", new ApiError("missing", 404), labels.detail.not_found],
  ])("refreshes the page when the prescription %s too", async (_name, answer, shown) => {
    await open();
    patch.mockRejectedValue(new ApiError("missing", 404));
    answers[prescriptionUrl(FIRST)] = answer;
    answers[ITEMS] = new ApiError("missing", 404);
    type("Dosage", "500mg");
    save();

    await waitFor(() =>
      expect(screen.queryByText("Give after meals")).toBeNull(),
    );
    expect(await screen.findByText(shown)).toBeVisible();
    expect(screen.queryByText("Medicine 1")).toBeNull();
  });

  it("goes back a page when the last medicine of a page was removed", async () => {
    let total = 11;
    get.mockImplementation(async (to, config) => {
      if (to !== ITEMS) return { data: { data: answers[to] } };
      const items = (config?.params as { page?: number })?.page === 2
        ? total > 10 ? [stored] : []
        : [medicine(7)];
      return { data: { data: page(items, total) } };
    });
    show(url);
    fireEvent.click(await screen.findByRole("button", { name: "Go to next page" }));
    await pressEdit();
    patch.mockImplementation(async () => {
      total = 10;
      throw new ApiError("missing", 404);
    });
    type("Dosage", "500mg");
    save();
    await waitFor(() => expect(screen.getByText("Medicine 7")).toBeVisible());
    expect(calls(ITEMS).at(-1)?.[1]).toMatchObject({ params: { page: 1 } });
  });

  it.each([
    [400, "Reason from the API", "Reason from the API"],
    [403, "Reason from the API", "Reason from the API"],
    [500, "Internal server error", edit.error],
  ])("keeps the form after a %s and saves again", async (status, message, shown) => {
    await open();
    patch.mockRejectedValueOnce(new ApiError(message, status));
    type("Dosage", "500mg");
    save();

    expect(await screen.findByRole("alert")).toHaveTextContent(shown);
    expect(field("Dosage")).toHaveValue("500mg");

    save();
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(patch).toHaveBeenCalledTimes(2);
  });

  it("has no edit action in read-only mode", async () => {
    render(
      <NextIntlClientProvider locale="en" messages={en}>
        <QueryClientProvider client={queryClient}>
          <PrescriptionView viewerId="viewer" medicalRecordId={FIRST} />
        </QueryClientProvider>
      </NextIntlClientProvider>,
    );
    expect(await screen.findByText("Medicine 1")).toBeVisible();
    expect(screen.queryByRole("button", { name: /^Edit/ })).toBeNull();
    expect(
      screen.queryByRole("columnheader", { name: labels.columns.action }),
    ).toBeNull();
  });
});

describe("remove medicine", () => {
  const url = `/admin/prescriptions/${FIRST}`;
  const text = labels.remove_medicine;

  const dialog = () => screen.getByRole("alertdialog");
  const closed = () =>
    waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
  const confirm = () =>
    fireEvent.click(within(dialog()).getByRole("button", { name: text.submit }));
  const pressRemove = async (name = "Medicine 1") => {
    fireEvent.click(
      await screen.findByRole("button", { name: `Remove ${name}` }),
    );
    await screen.findByRole("alertdialog");
  };
  async function open(address = url) {
    show(address);
    await pressRemove();
  }

  beforeEach(() => {
    remove.mockImplementation(async () => {
      answers[ITEMS] = page([medicine(7)]);
      return { data: { data: null } };
    });
  });

  it.each(["admin", "clinic-admin"])("removes only the confirmed medicine in %s", async (area) => {
    await open(`/${area}/prescriptions/${FIRST}`);
    expect(dialog()).toHaveTextContent(
      "Remove Medicine 1 from this prescription? This cannot be undone.",
    );
    expect(dialog()).not.toHaveTextContent(text.last);
    expect(remove).not.toHaveBeenCalled();
    confirm();

    await closed();
    expect(screen.queryByText("Medicine 1")).toBeNull();
    expect(screen.getByText("Medicine 7")).toBeVisible();
    expect(remove).toHaveBeenCalledExactlyOnceWith(
      "/api/prescription-items/item-1",
      { skipErrorToast: true },
    );
    expect(addToast).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ type: "success", description: text.success }),
    );
  });

  it("removes nothing after Cancel", async () => {
    await open();
    fireEvent.click(within(dialog()).getByRole("button", { name: text.cancel }));
    await closed();
    expect(remove).not.toHaveBeenCalled();
    expect(screen.getByText("Medicine 1")).toBeVisible();
  });

  it("keeps the prescription after its last medicine", async () => {
    answers[ITEMS] = page([medicine(1)]);
    remove.mockImplementation(async () => {
      answers[ITEMS] = page([]);
      return { data: { data: null } };
    });
    await open();
    expect(dialog()).toHaveTextContent(text.last);
    confirm();

    await closed();
    expect(await screen.findByText(labels.items.empty)).toBeVisible();
    expect(screen.getByText("Give after meals")).toBeVisible();
    expect(remove).toHaveBeenCalledOnce();
  });

  it("goes to the last page with medicines when a page becomes empty", async () => {
    let total = 11;
    get.mockImplementation(async (to, config) => {
      if (to !== ITEMS) return { data: { data: answers[to] } };
      const second = (config?.params as { page?: number })?.page === 2;
      const items = second ? (total > 10 ? [medicine(1)] : []) : [medicine(7)];
      return { data: { data: page(items, total) } };
    });
    remove.mockImplementation(async () => {
      total = 10;
      return { data: { data: null } };
    });
    show(url);
    fireEvent.click(await screen.findByRole("button", { name: "Go to next page" }));
    await pressRemove();
    // The only one on this page, but not the only one.
    expect(dialog()).not.toHaveTextContent(text.last);
    confirm();

    await closed();
    expect(await screen.findByText("Medicine 7")).toBeVisible();
    expect(screen.queryByText("Medicine 1")).toBeNull();
    expect(screen.queryByText(labels.items.empty)).toBeNull();
    expect(calls(ITEMS).at(-1)?.[1]).toMatchObject({ params: { page: 1 } });
  });

  it("says that the medicine was already removed and refreshes the list", async () => {
    await open();
    remove.mockRejectedValue(new ApiError("missing", 404));
    answers[ITEMS] = page([medicine(7)]);
    confirm();

    await closed();
    expect(await screen.findByText("Medicine 7")).toBeVisible();
    expect(screen.queryByText("Medicine 1")).toBeNull();
    expect(addToast).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ type: "info", description: text.not_found }),
    );
  });

  it.each([
    [403, "Reason from the API", "Reason from the API"],
    [500, "Internal server error", text.error],
  ])("shows a %s in the dialog and can try again", async (status, message, shown) => {
    await open();
    remove.mockRejectedValueOnce(new ApiError(message, status));
    confirm();

    expect(await within(dialog()).findByRole("alert")).toHaveTextContent(shown);
    expect(addToast).not.toHaveBeenCalled();
    confirm();
    await closed();
    expect(remove).toHaveBeenCalledTimes(2);
  });

  it("forgets an error when the dialog closes", async () => {
    await open();
    remove.mockRejectedValueOnce(new ApiError("Reason from the API", 403));
    confirm();
    await within(dialog()).findByRole("alert");
    fireEvent.click(within(dialog()).getByRole("button", { name: text.cancel }));
    await closed();

    await pressRemove("Medicine 7");
    expect(dialog()).toHaveTextContent("Remove Medicine 7");
    expect(within(dialog()).queryByRole("alert")).toBeNull();
  });

  it("sends one request for a double click and stays open while removing", async () => {
    let finish: (response: unknown) => void = () => {};
    remove.mockReturnValue(new Promise((resolve) => (finish = resolve)));
    await open();
    const button = within(dialog()).getByRole("button", { name: text.submit });
    fireEvent.click(button);
    fireEvent.click(button);

    expect(await screen.findByRole("button", { name: text.pending })).toBeDisabled();
    fireEvent.keyDown(dialog(), { key: "Escape" });
    expect(dialog()).toBeVisible();
    expect(remove).toHaveBeenCalledOnce();

    finish({ data: { data: null } });
    await closed();
  });

  it("has no remove action in read-only mode", async () => {
    render(
      <NextIntlClientProvider locale="en" messages={en}>
        <QueryClientProvider client={queryClient}>
          <PrescriptionView viewerId="viewer" medicalRecordId={FIRST} />
        </QueryClientProvider>
      </NextIntlClientProvider>,
    );
    expect(await screen.findByText("Medicine 1")).toBeVisible();
    expect(screen.queryByRole("button", { name: /^Remove/ })).toBeNull();
  });
});

describe("delete", () => {
  const url = `/admin/prescriptions/${FIRST}`;
  const text = labels.delete;

  const dialog = () => screen.getByRole("alertdialog");
  const closed = () =>
    waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
  const button = () => screen.findByRole("button", { name: text.title });
  const confirm = () =>
    fireEvent.click(within(dialog()).getByRole("button", { name: text.submit }));
  async function open(address = url) {
    show(address);
    await screen.findByText(labels.items.empty);
    fireEvent.click(await button());
    await screen.findByRole("alertdialog");
  }

  beforeEach(() => {
    answers[ITEMS] = page([]);
    remove.mockImplementation(async () => {
      answers[prescriptionUrl(FIRST)] = null;
      return { data: { data: null } };
    });
  });

  it.each(["admin", "clinic-admin"])("deletes an empty prescription in %s", async (area) => {
    await open(`/${area}/prescriptions/${FIRST}`);
    expect(screen.queryByText(text.remove_first)).toBeNull();
    expect(dialog()).toHaveTextContent("This cannot be undone.");
    expect(remove).not.toHaveBeenCalled();
    confirm();

    expect(await screen.findByText(labels.none)).toBeVisible();
    expect(screen.getByRole("button", { name: labels.form.title })).toBeEnabled();
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(screen.queryByText("Give after meals")).toBeNull();
    // The visit stays.
    expect(screen.getByText("Milo Clinic")).toBeVisible();
    expect(remove).toHaveBeenCalledExactlyOnceWith(
      `/api/prescriptions/${PRESCRIPTION}`,
      { skipErrorToast: true },
    );
    expect(addToast).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ type: "success", description: text.success }),
    );
  });

  it("is disabled with a reason while medicines remain", async () => {
    answers[ITEMS] = page([medicine(1)]);
    show(url);
    expect(await screen.findByText(text.remove_first)).toBeVisible();
    expect(await button()).toBeDisabled();
    expect(await button()).toHaveAccessibleDescription(text.remove_first);
  });

  it("is disabled until the medicines have loaded", async () => {
    let finish: (response: unknown) => void = () => {};
    get.mockImplementation((to) =>
      to === ITEMS
        ? new Promise((resolve) => (finish = resolve))
        : Promise.resolve({ data: { data: answers[to] } }),
    );
    show(url);
    expect(await button()).toBeDisabled();
    expect(screen.queryByText(text.remove_first)).toBeNull();

    finish({ data: { data: page([]) } });
    await waitFor(async () => expect(await button()).toBeEnabled());
  });

  it("stays disabled when the medicines cannot be loaded", async () => {
    answers[ITEMS] = new ApiError("failure", 409);
    show(url);
    expect(await screen.findByText(labels.items.error)).toBeVisible();
    expect(await button()).toBeDisabled();
  });

  it("is enabled once the last medicine is removed", async () => {
    answers[ITEMS] = page([medicine(1)]);
    remove.mockImplementation(async () => {
      answers[ITEMS] = page([]);
      return { data: { data: null } };
    });
    show(url);
    fireEvent.click(
      await screen.findByRole("button", { name: "Remove Medicine 1" }),
    );
    fireEvent.click(
      within(await screen.findByRole("alertdialog")).getByRole("button", {
        name: labels.remove_medicine.submit,
      }),
    );
    await closed();
    expect(await button()).toBeEnabled();
    expect(screen.queryByText(text.remove_first)).toBeNull();
  });

  it("deletes nothing after Cancel", async () => {
    await open();
    fireEvent.click(within(dialog()).getByRole("button", { name: text.cancel }));
    await closed();
    expect(remove).not.toHaveBeenCalled();
    expect(screen.getByText("Give after meals")).toBeVisible();
  });

  it("shows a medicine that was added meanwhile", async () => {
    await open();
    remove.mockRejectedValue(new ApiError("has items", 409));
    answers[ITEMS] = page([medicine(1)]);
    confirm();

    await closed();
    expect(screen.getByText("Medicine 1")).toBeVisible();
    expect(await button()).toBeDisabled();
    expect(remove).toHaveBeenCalledOnce();
    expect(addToast).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ type: "info", description: text.has_medicines }),
    );
  });

  it("refreshes the page when it was already deleted", async () => {
    await open();
    remove.mockRejectedValue(new ApiError("missing", 404));
    answers[prescriptionUrl(FIRST)] = null;
    confirm();

    expect(await screen.findByText(labels.none)).toBeVisible();
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(addToast).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ type: "info", description: text.not_found }),
    );
  });

  it.each([
    [403, "Reason from the API", "Reason from the API"],
    [500, "Internal server error", text.error],
  ])("shows a %s in the dialog and can try again", async (status, message, shown) => {
    await open();
    remove.mockRejectedValueOnce(new ApiError(message, status));
    confirm();

    expect(await within(dialog()).findByRole("alert")).toHaveTextContent(shown);
    expect(addToast).not.toHaveBeenCalled();
    confirm();
    expect(await screen.findByText(labels.none)).toBeVisible();
    expect(remove).toHaveBeenCalledTimes(2);
  });

  it("sends one request for a double click and stays open while deleting", async () => {
    let finish: (response: unknown) => void = () => {};
    remove.mockReturnValue(new Promise((resolve) => (finish = resolve)));
    await open();
    const submit = within(dialog()).getByRole("button", { name: text.submit });
    fireEvent.click(submit);
    fireEvent.click(submit);

    expect(await screen.findByRole("button", { name: text.pending })).toBeDisabled();
    fireEvent.keyDown(dialog(), { key: "Escape" });
    expect(dialog()).toBeVisible();
    expect(remove).toHaveBeenCalledOnce();

    answers[prescriptionUrl(FIRST)] = null;
    finish({ data: { data: null } });
    expect(await screen.findByText(labels.none)).toBeVisible();
  });

  it("has no delete button in read-only mode", async () => {
    render(
      <NextIntlClientProvider locale="en" messages={en}>
        <QueryClientProvider client={queryClient}>
          <PrescriptionView viewerId="viewer" medicalRecordId={FIRST} />
        </QueryClientProvider>
      </NextIntlClientProvider>,
    );
    expect(await screen.findByText(labels.items.empty)).toBeVisible();
    expect(screen.queryByRole("button")).toBeNull();
  });
});
