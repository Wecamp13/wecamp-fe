import { renderToString } from "react-dom/server";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, describe, expect, it, vi } from "vitest";
import axiosClient from "@/api/axios-client";
import { ApiError } from "@/lib/errors";
import en from "@/messages/en.json";
import viMessages from "@/messages/vi.json";
import Cookies from "js-cookie";
import { petListSchema } from "../../schemas/pet-list.schema";
import { PetDetails } from "../PetDetails";
import { AdminPetDetails } from "./AdminPetDetails";
import { AdminPetListPage } from "./AdminPetListPage";

vi.mock("next/navigation", async () => {
  const { useSyncExternalStore } = await import("react");
  const navigate = (url: string, replace = false) => {
    if (replace) window.history.replaceState(null, "", url);
    else window.history.pushState(null, "", url);
    window.dispatchEvent(new PopStateEvent("popstate"));
  };
  return {
    useRouter: () => ({
      push: (url: string) => navigate(url),
      replace: (url: string) => navigate(url, true),
    }),
    useSearchParams() {
      const query = useSyncExternalStore(
        (listener) => {
          window.addEventListener("popstate", listener);
          return () => window.removeEventListener("popstate", listener);
        },
        () => window.location.search,
        () => "",
      );
      return new URLSearchParams(query);
    },
  };
});
vi.mock("@/api/axios-client", () => ({ default: { get: vi.fn(), delete: vi.fn() } }));
const get = vi.mocked(axiosClient.get);
const remove = vi.mocked(axiosClient.delete);
function tokenWithRoles(roles: string[]) {
  const bytes = new TextEncoder().encode(JSON.stringify({ roles }));
  const payload = btoa(String.fromCharCode(...bytes))
    .replace(/-/g, "+")
    .replace(/_/g, "/")
    .replace(/=/g, "");
  return `header.${payload}.signature`;
}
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
  Cookies.set("accessToken", tokenWithRoles(roles));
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
  window.history.replaceState(null, "", "/admin/pets");
  sessionStorage.clear();
  Cookies.remove("accessToken");
  get.mockReset();
  remove.mockReset();
});

describe("Admin pet management", () => {
  it("reuses the same keyword without adding another history or storage entry", async () => {
    get.mockResolvedValue({ data: response });
    show();
    const input = await screen.findByRole("searchbox");
    const submit = screen.getByRole("button", { name: en.pets.admin.search });
    fireEvent.change(input, { target: { value: "An" } });
    fireEvent.click(submit);
    await waitFor(() => expect(window.location.search).toContain("searchKey="));
    const url = window.location.href;
    const entries = window.history.length;
    await act(async () => { fireEvent.click(submit); });
    expect(window.location.href).toBe(url);
    expect(window.history.length).toBe(entries);
    expect(sessionStorage.length).toBe(1);

    cleanup();
    sessionStorage.clear();
    show();
    expect(await screen.findByText(en.pets.admin.searchUnavailable)).toBeVisible();
    expect(screen.getByRole("searchbox")).toHaveValue("");
  });

  it("keeps an owner-only filter without warning about a lost keyword", async () => {
    get.mockResolvedValue({ data: response });
    show();
    fireEvent.click(await screen.findByRole("button", { name: "Filter by owner An" }));
    expect(window.location.search).toBe("?owner_user_id=" + owner.id);
    expect(screen.getByRole("button", { name: en.pets.admin.clear })).toBeEnabled();
    cleanup();
    sessionStorage.clear();
    show();
    await screen.findByText("Mít");
    expect(get.mock.lastCall?.[1]?.params).toMatchObject({ owner_user_id: owner.id });
    expect(screen.queryByText(en.pets.admin.searchUnavailable)).toBeNull();
  });

  it("reports invalid pet IDs for a details API 400", async () => {
    Cookies.set("accessToken", tokenWithRoles(["ADMIN"]));
    get.mockResolvedValueOnce({ data: { data: { id: "viewer", roles: ["ADMIN"] } } })
      .mockRejectedValueOnce(new ApiError("invalid", 400));
    render(
      <NextIntlClientProvider locale="en" messages={en} timeZone="UTC">
        <QueryClientProvider client={new QueryClient()}>
          <AdminPetDetails petId={pet.id} />
        </QueryClientProvider>
      </NextIntlClientProvider>,
    );
    expect(await screen.findByRole("alert")).toHaveTextContent(en.pets.details.invalid_id);
  });

  it("restores the applied search and page as the first request after returning from details", async () => {
    get.mockResolvedValue({ data: response });
    show();
    await screen.findByText("Mít");
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "owner@example.com" } });
    fireEvent.click(screen.getByRole("button", { name: en.pets.admin.search }));
    await waitFor(() => expect(get.mock.lastCall?.[1]?.params).toMatchObject({ search: "owner@example.com" }));
    fireEvent.click(await screen.findByRole("button", { name: "Go to next page" }));
    await waitFor(() => expect(get.mock.lastCall?.[1]?.params).toMatchObject({ page: 2 }));
    const href = (await screen.findByRole("link", { name: "View profile for Mít" })).getAttribute("href");
    expect(href).toContain("page=2");
    expect(href).toContain("searchKey=");
    expect(href).not.toContain("owner");

    cleanup();
    window.history.replaceState(null, "", href);
    const profile = { id: "viewer", roles: ["ADMIN"] };
    get.mockClear();
    get.mockResolvedValueOnce({ data: { data: profile } }).mockResolvedValueOnce({
      data: { code: 200, message: "OK", data: { ...pet, owner: { ...owner, email: "owner@example.com", phone: null } } },
    });
    render(
      <NextIntlClientProvider locale="en" messages={en} timeZone="UTC">
        <QueryClientProvider client={new QueryClient()}>
          <AdminPetDetails petId={pet.id} />
        </QueryClientProvider>
      </NextIntlClientProvider>,
    );
    expect(await screen.findByText("owner@example.com")).toBeVisible();
    expect(get).toHaveBeenLastCalledWith("/api/pets/" + pet.id, expect.anything());
    const back = screen.getByRole("link", { name: en.pets.admin.back }).getAttribute("href");
    expect(back).toBe("/admin/pets" + window.location.search);

    cleanup();
    window.history.replaceState(null, "", back);
    get.mockClear().mockResolvedValue({ data: response });
    show();
    await screen.findByText("Mít");
    expect(get).toHaveBeenCalledTimes(2);
    expect(get.mock.lastCall?.[1]?.params).toMatchObject({ page: 2, search: "owner@example.com" });
    expect(screen.getByRole("searchbox")).toHaveValue("owner@example.com");
  });

  it("keeps public filters when a link's stored search is unavailable", async () => {
    window.history.replaceState(null, "", "/admin/pets?page=2&species=Dog&searchKey=" + pet.id);
    get.mockResolvedValue({ data: response });
    show();
    expect(await screen.findByText(en.pets.admin.searchUnavailable)).toBeVisible();
    await screen.findByText("Mít");
    expect(get.mock.lastCall?.[1]?.params).toMatchObject({ page: 2, species: "Dog" });
    expect(get.mock.lastCall?.[1]?.params).not.toHaveProperty("search");
  });

  it("hydrates the loading state even when the sidebar has already cached the profile", async () => {
    Cookies.set("accessToken", tokenWithRoles(["ADMIN"]));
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
    get.mockImplementation(async (url: string) => {
      if (url === "/api/profile") {
        return { data: { data: identity } };
      }
      return { data: empty };
    });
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
    fireEvent.click(screen.getByRole("combobox", { name: en.pets.details.fields.gender }));
    const genderOption = await screen.findByRole("option", { name: en.pets.details.gender.Male });
    fireEvent.pointerDown(genderOption);
    fireEvent.click(genderOption);
    fireEvent.click(screen.getByRole("button", { name: en.pets.admin.search }));
    await check({ ...defaults, gender: "Male", search: "An" });
    expect(screen.getByRole("button", { name: en.pets.admin.clear })).toBeEnabled();
    fireEvent.click(await screen.findByRole("button", { name: "Filter by owner An" }));
    await check({ ...defaults, gender: "Male", owner_user_id: owner.id });
    expect(screen.getByRole("searchbox")).toHaveValue("");
    const clear = screen.getByRole("button", { name: en.pets.admin.clear });
    expect(clear).toBeEnabled();
    fireEvent.click(clear);
    await check(defaults);
    await waitFor(() => expect(clear).toBeDisabled());
  });

  it("filters all other species or a specific name and distinguishes empty states", async () => {
    get.mockResolvedValue({ data: empty });
    show();
    await screen.findByText(en.pets.admin.empty);
    fireEvent.click(screen.getByRole("combobox", { name: en.pets.details.fields.species }));
    const speciesOption = await screen.findByRole("option", { name: en.pets.create.Other });
    fireEvent.pointerDown(speciesOption);
    fireEvent.click(speciesOption);
    const submit = screen.getByRole("button", { name: en.pets.admin.search });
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

describe("Pet deletion", () => {
  function showDetails(customer = false) {
    Cookies.set("accessToken", tokenWithRoles([customer ? "CUSTOMER" : "ADMIN"]));
    get.mockResolvedValueOnce({ data: { data: { id: "viewer", roles: [customer ? "CUSTOMER" : "ADMIN"] } } });
    get.mockResolvedValue({ data: { code: 200, message: "OK", data: {
      ...pet, owner: customer ? undefined : { ...owner, email: null, phone: null },
    } } });
    render(
      <NextIntlClientProvider locale="en" messages={en} timeZone="UTC">
        <QueryClientProvider client={new QueryClient()}>
          {customer ? <PetDetails petId={pet.id} /> : <AdminPetDetails petId={pet.id} />}
        </QueryClientProvider>
      </NextIntlClientProvider>,
    );
  }

  it("cancels without deleting and deletes only the confirmed row with a duplicate name", async () => {
    const second = { ...pet, id: owner.id, owner: { ...owner, full_name: "Bình" } };
    get.mockResolvedValue({ data: { ...response, data: { ...response.data, items: [pet, second] } } });
    show();
    expect(await screen.findByText(en.pets.admin.actions)).toBeVisible();
    const buttons = await screen.findAllByRole("button", { name: en.pets.delete.trigger.replace("{name}", pet.name) });
    fireEvent.click(buttons[1]);
    await screen.findByRole("alertdialog");
    expect(screen.getByText(en.pets.admin.deleteOwner.replace("{name}", "Bình"))).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: en.pets.delete.cancel }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(remove).not.toHaveBeenCalled();

    const currentButtons = await screen.findAllByRole("button", { name: en.pets.delete.trigger.replace("{name}", pet.name) });
    fireEvent.click(currentButtons[1]);
    remove.mockImplementation(async () => {
      get.mockResolvedValue({ data: response });
      return { data: { code: 200, message: "OK", data: null } };
    });
    const confirm = await screen.findByRole("button", { name: en.pets.delete.confirm });
    fireEvent.click(confirm);
    fireEvent.click(confirm);
    await waitFor(() => expect(screen.queryByText("Bình")).toBeNull());
    expect(remove).toHaveBeenCalledExactlyOnceWith("/api/pets/" + second.id);
    expect(screen.getByText("Mít")).toBeVisible();
  });

  it("returns to the filtered list from admin details on success", async () => {
    window.history.replaceState(null, "", "/admin/pets/" + pet.id + "?page=2&species=Dog");
    showDetails();
    remove.mockResolvedValue({ data: { code: 200, message: "OK", data: null } });
    expect(await screen.findByRole("link", { name: en.pets.edit.action })).toHaveAttribute(
      "href", "/admin/pets/" + pet.id + "/edit?page=2&species=Dog",
    );
    fireEvent.click(screen.getByRole("button", { name: en.pets.admin.deleteAction }));
    fireEvent.click(screen.getByRole("button", { name: en.pets.delete.confirm }));
    await waitFor(() => expect(window.location.pathname).toBe("/admin/pets"));
    expect(window.location.search).toBe("?page=2&species=Dog");
    expect(remove).toHaveBeenCalledExactlyOnceWith("/api/pets/" + pet.id);
  });

  it.each([
    [400, en.pets.admin.deleteInvalid], [401, en.pets.create.expired],
    [403, en.pets.delete.denied], [404, en.pets.admin.detailsMissing],
    [500, en.pets.admin.deleteUnconfirmed],
  ])("shows the appropriate error for DELETE %i without removing the row", async (status, message) => {
    get.mockResolvedValue({ data: response });
    remove.mockRejectedValue(new ApiError("failed", status));
    show();
    fireEvent.click(await screen.findByRole("button", { name: en.pets.delete.trigger.replace("{name}", pet.name) }));
    fireEvent.click(screen.getByRole("button", { name: en.pets.delete.confirm }));
    expect(await screen.findByRole("alert")).toHaveTextContent(message);
    expect(screen.getByRole("button", { name: en.pets.delete.confirm })).toBeDisabled();
    expect(remove).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("button", { name: en.pets.delete.cancel }));
    expect(await screen.findByText(pet.name)).toBeVisible();
  });

  it("preserves the existing customer delete flow", async () => {
    showDetails(true);
    remove.mockResolvedValue({ data: { code: 200, message: "OK", data: null } });
    fireEvent.click(await screen.findByRole("button", { name: en.pets.delete.trigger.replace("{name}", pet.name) }));
    fireEvent.click(screen.getByRole("button", { name: en.pets.delete.confirm }));
    await waitFor(() => expect(window.location.pathname).toBe("/customer/pets"));
    expect(remove).toHaveBeenCalledExactlyOnceWith("/api/pets/" + pet.id);
  });
});
