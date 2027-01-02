import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, describe, expect, it, vi } from "vitest";
import axiosClient from "@/api/axios-client";
import { uploadPetAvatar } from "@/features/media/api/media.api";
import { ApiError } from "@/lib/errors";
import Cookies from "js-cookie";
import en from "@/messages/en.json";
import { PetEditForm } from "../PetEditForm";
import { AdminPetEditForm } from "./AdminPetEditForm";

const replace = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace, bfcacheId: "editor" }),
  useSearchParams: () => new URLSearchParams("page=3&species=Other"),
}));
vi.mock("@/api/axios-client", () => ({ default: { get: vi.fn(), patch: vi.fn() } }));
vi.mock("@/features/media/api/media.api", () => ({ uploadPetAvatar: vi.fn() }));
vi.mock("@/components/ui/toast", () => ({ toast: { add: vi.fn() } }));

const get = vi.mocked(axiosClient.get);
const patch = vi.mocked(axiosClient.patch);
const upload = vi.mocked(uploadPetAvatar);
function tokenWithRoles(roles: string[]) {
  const bytes = new TextEncoder().encode(JSON.stringify({ roles }));
  const payload = btoa(String.fromCharCode(...bytes))
    .replace(/-/g, "+")
    .replace(/_/g, "/")
    .replace(/=/g, "");
  return `header.${payload}.signature`;
}
const owner = {
  id: "10000000-0000-4000-8000-000000000001",
  full_name: "An", email: "an@example.com", phone: null,
};
const pet = {
  id: "20000000-0000-4000-8000-000000000002",
  name: "Mít", species: "Rùa", breed: "Test breed", gender: null,
  date_of_birth: null, weight: 12, color: null, notes: null, avatar_url: null,
};
const response = { code: 200, message: "OK", data: pet };

function show(role = "ADMIN", customerPage = false) {
  Cookies.set("accessToken", tokenWithRoles([role]));
  const client = new QueryClient();
  get.mockResolvedValueOnce({ data: { data: { id: "viewer", roles: [role] } } })
    .mockResolvedValue({ data: customerPage ? response : { ...response, data: { ...pet, owner } } });
  render(
    <NextIntlClientProvider locale="en" messages={en} timeZone="UTC">
      <QueryClientProvider client={client}>
        {customerPage ? <PetEditForm petId={pet.id} /> : <AdminPetEditForm petId={pet.id} />}
      </QueryClientProvider>
    </NextIntlClientProvider>,
  );
  return client;
}

afterEach(() => {
  cleanup();
  Cookies.remove("accessToken");
  vi.unstubAllGlobals();
  vi.resetAllMocks();
});

const save = () => screen.getByRole("button", { name: en.pets.edit.save });
const changeName = async () => fireEvent.change(await screen.findByDisplayValue(pet.name), {
  target: { value: "Luna" },
});

describe("Pet editing", () => {
  it.each(["CUSTOMER", "CLINIC_ADMIN"])("blocks %s from admin editing", async (role) => {
    show(role);
    expect(await screen.findByRole("alert")).toHaveTextContent(en.pets.admin.forbidden);
    expect(get).toHaveBeenCalledTimes(1);
  });

  it("sends only edits once, preserves the owner and restores the list query", async () => {
    const client = show();
    const list = ["pets", "admin", "viewer", "list", {}, 3];
    client.setQueryData(list, {});
    patch.mockResolvedValue({ data: { ...response, data: { ...pet, breed: null } } });
    expect(await screen.findByText(owner.email)).toBeVisible();
    expect(screen.queryByDisplayValue(owner.email)).toBeNull();
    expect(screen.getByDisplayValue("Rùa")).toBeVisible();
    expect(save()).toBeDisabled();
    fireEvent.change(screen.getByDisplayValue("Test breed"), { target: { value: "" } });
    await waitFor(() => expect(save()).toBeEnabled());
    const submit = save();
    fireEvent.click(submit);
    fireEvent.click(submit);
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/admin/pets/" + pet.id + "?page=3&species=Other"));
    expect(patch).toHaveBeenCalledTimes(1);
    expect(patch).toHaveBeenCalledWith("/api/pets/" + pet.id, { breed: null });
    expect(client.getQueryData(["pets", "admin", "viewer", "detail", pet.id])).toMatchObject({ owner, breed: null });
    expect(client.getQueryState(list)?.isInvalidated).toBe(true);
  });

  it("preserves changes after a validation failure and handles deletion during editing", async () => {
    show();
    patch.mockRejectedValueOnce(new ApiError("invalid", 400)).mockRejectedValueOnce(new ApiError("gone", 404));
    await changeName();
    await waitFor(() => expect(save()).toBeEnabled());
    fireEvent.click(save());
    await screen.findByText(en.pets.edit.invalid);
    expect(screen.getByDisplayValue("Luna")).toBeVisible();
    fireEvent.click(save());
    await screen.findByText(en.pets.admin.detailsMissing);
    expect(screen.getByRole("link")).toHaveAttribute("href", "/admin/pets?page=3&species=Other");
  });

  it("stops on upload failure and reuses a successful upload after a failed PATCH", async () => {
    show();
    await changeName();
    await waitFor(() => expect(save()).toBeEnabled());
    vi.stubGlobal("URL", class extends URL {
      static createObjectURL = () => "blob:photo";
      static revokeObjectURL = vi.fn();
    });
    const input = document.querySelector<HTMLInputElement>('input[type="file"]')!;
    const file = new File(["image"], "photo.png", { type: "image/png" });
    upload.mockRejectedValueOnce(new Error("offline")).mockResolvedValue("file-id");
    patch.mockRejectedValueOnce(new ApiError("invalid", 400)).mockResolvedValue({ data: response });
    fireEvent.change(input, { target: { files: [file] } });
    fireEvent.click(save());
    await screen.findByText(en.pets.edit.uploadFailed);
    expect(patch).not.toHaveBeenCalled();
    fireEvent.click(save());
    await screen.findByText(en.pets.edit.invalid);
    fireEvent.click(save());
    await waitFor(() => expect(replace).toHaveBeenCalled());
    expect(upload).toHaveBeenCalledTimes(2);
    expect(patch).toHaveBeenLastCalledWith("/api/pets/" + pet.id, { name: "Luna", avatar_file_id: "file-id" });
  });

  it("confirms discard before returning to the same admin profile", async () => {
    show();
    await changeName();
    await waitFor(() => expect(save()).toBeEnabled());
    fireEvent.click(screen.getByRole("button", { name: en.pets.create.cancel }));
    await screen.findByRole("alertdialog");
    expect(replace).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: en.pets.create.discard }));
    expect(replace).toHaveBeenCalledWith("/admin/pets/" + pet.id + "?page=3&species=Other");
    expect(patch).not.toHaveBeenCalled();
  });

  it("keeps the customer route and cache independent", async () => {
    const client = show("CUSTOMER", true);
    patch.mockResolvedValue({ data: { ...response, data: { ...pet, name: "Luna" } } });
    await changeName();
    await waitFor(() => expect(save()).toBeEnabled());
    fireEvent.click(save());
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/customer/pets/" + pet.id));
    expect(client.getQueryData(["pets", "detail", "viewer", pet.id])).toMatchObject({ name: "Luna" });
    expect(client.getQueriesData({ queryKey: ["pets", "admin"] })).toHaveLength(0);
  });
});
