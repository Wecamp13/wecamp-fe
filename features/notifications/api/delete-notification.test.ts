import { AxiosError, type AxiosAdapter } from "axios";
import { beforeEach, expect, it, vi } from "vitest";

import axiosClient from "@/api/axios-client";
import { toast } from "@/components/ui/toast";
import { deleteNotification } from "./notification.api";

vi.mock("@/components/ui/toast", () => ({ toast: { add: vi.fn() } }));

const ID = "0b9f6c1e-3a52-4d7c-9e1f-2a6b8c4d5e6f";
const adapter = vi.fn<AxiosAdapter>();

beforeEach(() => {
  vi.mocked(toast.add).mockClear();
  adapter.mockReset().mockImplementation(async (config) => ({
    data: {},
    status: 200,
    statusText: "OK",
    headers: {},
    config,
  }));
  axiosClient.defaults.adapter = adapter;
});

it("deletes exactly the given notification", async () => {
  await deleteNotification(ID);

  expect(adapter).toHaveBeenCalledOnce();
  expect(adapter.mock.calls[0][0]).toMatchObject({
    method: "delete",
    url: `/api/notifications/${ID}`,
  });
});

// Without a valid id the address is the one that deletes everything.
it.each([
  "",
  " ",
  "\t\n",
  ".",
  "..",
  "/",
  "?",
  "#",
  "%2e",
  "undefined",
  `${ID}/`,
  `${ID}/..`,
  `../${ID}`,
  `${ID}?all=true`,
  ` ${ID}`,
  `${ID}\n`,
  `${ID}\n${ID}`,
  ID.slice(1),
  undefined,
  null,
])("sends nothing for the id %j", async (id) => {
  await expect(deleteNotification(id as string)).rejects.toThrow();
  expect(adapter).not.toHaveBeenCalled();
});

it("leaves the message of a failure to the caller", async () => {
  adapter.mockImplementation(async (config) => {
    throw new AxiosError("failed", undefined, config, null, {
      status: 500,
      statusText: "",
      data: { message: "Server text" },
      headers: {},
      config,
    });
  });

  await expect(deleteNotification(ID)).rejects.toMatchObject({
    statusCode: 500,
  });
  expect(adapter).toHaveBeenCalledOnce();
  expect(toast.add).not.toHaveBeenCalled();
});
