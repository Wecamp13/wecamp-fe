import { renderToString } from "react-dom/server";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, describe, expect, it, vi } from "vitest";
import axiosClient from "@/api/axios-client";
import { ApiError } from "@/lib/errors";
import en from "@/messages/en.json";
import viMessages from "@/messages/vi.json";
import { petListSchema } from "../../schemas/pet-list.schema";
import { AdminPetListPage } from "./AdminPetListPage";

vi.mock("@/api/axios-client", () => ({ default: { get: vi.fn() } }));
const get = vi.mocked(axiosClient.get);
const owner = { id: "10000000-0000-4000-8000-000000000001", full_name: "An" };
const pet = {
  id: "20000000-0000-4000-8000-000000000002", name: "Mít", species: "Dog",
  breed: null, gender: null, date_of_birth: null, weight: 12, color: null,
  notes: null, avatar_url: null, owner,
};
const response = {
  code: 200, message: "OK",
  data: { items: [pet], meta: { page: 1, limit: 10, total: 12, total_pages: 2 } },
};
const empty = {
  ...response, data: { items: [], meta: { page: 1, limit: 10, total: 0, total_pages: 0 } },
};

function show(roles = ["ADMIN"], locale = "en") {
  const client = new QueryClient();
  get.mockResolvedValueOnce({ data: { data: { id: "viewer", roles } } });
  render(
    <NextIntlClientProvider locale={locale} messages={locale === "en" ? en : viMessages} timeZone="UTC">
      <QueryClientProvider client={client}><AdminPetListPage /></QueryClientProvider>
    </NextIntlClientProvider>,
  );
  return client;
}

afterEach(() => {
  cleanup();
  get.mockReset();
});

describe("Admin pet management", () => {
  it("hydrates the loading state even when the sidebar has already cached the profile", async () => {
    const client = new QueryClient();
    const app = (
      <NextIntlClientProvider locale="en" messages={en} timeZone="UTC">
        <QueryClientProvider client={client}><AdminPetListPage /></QueryClientProvider>
      </NextIntlClientProvider>
    );
    const container = document.createElement("div");
    document.body.appendChild(container);
    container.innerHTML = renderToString(app);
    expect(container).toHaveTextContent(en.pets.admin.loading);

    const identity = { id: "viewer", roles: ["ADMIN"] };
    client.setQueryData(["profile", "identity"], identity);
    get.mockResolvedValueOnce({ data: { data: identity } }).mockResolvedValue({ data: empty });
    const onRecoverableError = vi.fn();
    render(app, { container, hydrate: true, onRecoverableError });
    await screen.findByText(en.pets.admin.empty);
    expect(onRecoverableError).not.toHaveBeenCalled();
  });

  it.each(["CUSTOMER", "CLINIC_ADMIN"])("blocks %s before requesting pets", async (role) => {
    show([role], "vi");
    expect(await screen.findByRole("alert")).toHaveTextContent(viMessages.pets.admin.forbidden);
    expect(get).toHaveBeenCalledTimes(1);
    expect(get).toHaveBeenCalledWith("/api/profile", expect.anything());
  });

  it("keeps administrator responses separate from My Pets and links to the correct profile", async () => {
    get.mockResolvedValue({ data: response });
    const client = show(["CUSTOMER", "ADMIN"]);
    expect(await screen.findByRole("link", { name: "View profile for Mít" }))
      .toHaveAttribute("href", "/admin/pets/" + pet.id);
    expect(client.getQueriesData({ queryKey: ["pets", "admin", "viewer"] })).toHaveLength(1);
    expect(client.getQueriesData({ queryKey: ["pets", "mine"] })).toHaveLength(0);
    expect(petListSchema.safeParse(response).success).toBe(false);
    expect(petListSchema.safeParse({
      ...response, data: { ...response.data, items: [{ ...pet, owner: undefined }] },
    }).success).toBe(true);
  });

  it("paginates and applies search, exact owner and reset on the server", async () => {
    get.mockResolvedValue({ data: response });
    show();
    fireEvent.click(await screen.findByRole("button", { name: "Go to next page" }));
    const check = (params: object) => waitFor(() =>
      expect(get).toHaveBeenLastCalledWith("/api/pets", expect.objectContaining({ params })));
    const defaults = { page: 1, limit: 10, sort_by: "created_at", sort_order: "DESC" };
    await check({ ...defaults, page: 2 });
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: " An " } });
    fireEvent.change(screen.getByRole("combobox", { name: "Gender" }), { target: { value: "Male" } });
    fireEvent.click(screen.getByRole("button", { name: "Search" }));
    await check({ ...defaults, gender: "Male", search: "An" });
    fireEvent.click(await screen.findByRole("button", { name: "Filter by owner An" }));
    await check({ ...defaults, gender: "Male", owner_user_id: owner.id });
    expect(screen.getByRole("searchbox")).toHaveValue("");
    fireEvent.click(screen.getByRole("button", { name: "Reset filters" }));
    await check(defaults);
  });

  it("filters all other species or a specific name and distinguishes empty states", async () => {
    get.mockResolvedValue({ data: empty });
    show();
    await screen.findByText(en.pets.admin.empty);
    fireEvent.change(screen.getByRole("combobox", { name: "Species" }), { target: { value: "Other" } });
    const submit = screen.getByRole("button", { name: "Search" });
    fireEvent.click(submit);
    await screen.findByText(en.pets.admin.none);
    expect(get.mock.lastCall?.[1]?.params).toMatchObject({ species: "Other" });
    fireEvent.change(screen.getByLabelText(/Other species name/), { target: { value: " Rùa " } });
    fireEvent.click(submit);
    await waitFor(() => expect(get.mock.lastCall?.[1]?.params).toMatchObject({ species: "Rùa" }));

    fireEvent.change(screen.getByLabelText(/Other species name/), { target: { value: "   " } });
    fireEvent.click(submit);
    await waitFor(() => expect(get.mock.lastCall?.[1]?.params).toMatchObject({ species: "Other" }));
  });

  it("returns to the last available page after a deletion", async () => {
    get.mockResolvedValue({ data: response });
    show();
    const next = await screen.findByRole("button", { name: "Go to next page" });
    get.mockResolvedValueOnce({ data: {
      ...empty, data: { items: [], meta: { page: 2, limit: 10, total: 10, total_pages: 1 } },
    } });
    fireEvent.click(next);
    await waitFor(() => expect(get).toHaveBeenCalledTimes(4));
    expect(get.mock.lastCall?.[1]?.params).toMatchObject({ page: 1 });
    await screen.findByText("Mít");
  });

  it("retries a server failure once and supports manual retry", async () => {
    get.mockRejectedValue(new ApiError("failed", 500));
    show();
    await screen.findByRole("alert", {}, { timeout: 4000 });
    expect(get).toHaveBeenCalledTimes(3);
    get.mockResolvedValue({ data: response });
    fireEvent.click(screen.getByRole("button", { name: en.pets.retry }));
    await screen.findByText("Mít");
  });

  it.each([400, 401, 403])("shows an API error for %i", async (status) => {
    get.mockRejectedValue(new ApiError("failed", status));
    show();
    await screen.findByRole("alert");
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });

  it("allows retry after a malformed response", async () => {
    get.mockResolvedValue({ data: {} });
    show();
    expect(await screen.findByRole("alert")).toHaveTextContent(en.pets.admin.error);
    get.mockResolvedValue({ data: empty });
    fireEvent.click(screen.getByRole("button", { name: en.pets.retry }));
    await screen.findByText(en.pets.admin.empty);
  });
});
